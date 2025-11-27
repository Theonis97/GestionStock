const { MongoClient, ObjectId } = require('mongodb')

// Utiliser la même configuration que l'application
const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017'
const DB_NAME = process.env.DB_NAME || 'intech-stock'

async function fixOrganizationIds() {
  const client = new MongoClient(MONGODB_URI)
  
  try {
    await client.connect()
    console.log('✅ Connecté à MongoDB')
    
    const db = client.db(DB_NAME)
    const usersCollection = db.collection('users')
    const boutiquesCollection = db.collection('boutiques')
    const organizationsCollection = db.collection('organizations')
    
    // 1. Récupérer toutes les organisations
    const organizations = await organizationsCollection.find({}).toArray()
    console.log(`\n📋 ${organizations.length} organisation(s) trouvée(s)`)
    
    if (organizations.length === 0) {
      console.log('⚠️ Aucune organisation trouvée. Le script ne peut pas continuer.')
      return
    }
    
    // 2. Pour chaque organisation, trouver son propriétaire (ownerId)
    const orgMap = new Map()
    for (const org of organizations) {
      const owner = await usersCollection.findOne({ 
        _id: org.ownerId,
        role: 'ADMIN'
      })
      
      if (owner) {
        orgMap.set(owner.email, {
          orgId: org._id,
          orgName: org.name,
          ownerEmail: owner.email
        })
        console.log(`\n🏢 Organisation: ${org.name}`)
        console.log(`   - ID: ${org._id}`)
        console.log(`   - Propriétaire: ${owner.email} (${owner.firstName} ${owner.lastName})`)
      }
    }
    
    // 3. Corriger les utilisateurs : assigner organizationId basé sur leur email ou leur boutique
    console.log('\n\n🔧 Correction des utilisateurs...')
    const users = await usersCollection.find({}).toArray()
    let usersFixed = 0
    let usersSkipped = 0
    
    for (const user of users) {
      // Si l'utilisateur a déjà un organizationId correct, vérifier qu'il correspond
      if (user.organizationId) {
        const org = organizations.find(o => o._id.toString() === user.organizationId.toString())
        if (org) {
          // Vérifier si l'utilisateur est le propriétaire ou appartient à cette organisation
          const isOwner = org.ownerId.toString() === user._id.toString()
          const hasCorrectOrg = org.ownerId.toString() === user._id.toString() || 
                               (user.boutiqueId && await checkBoutiqueBelongsToOrg(user.boutiqueId, org._id, boutiquesCollection))
          
          if (hasCorrectOrg) {
            usersSkipped++
            continue
          }
        }
      }
      
      // Trouver l'organisation de l'utilisateur
      let targetOrgId = null
      
      // Méthode 1: Si l'utilisateur est ADMIN, chercher l'organisation dont il est propriétaire
      if (user.role === 'ADMIN') {
        const org = organizations.find(o => o.ownerId.toString() === user._id.toString())
        if (org) {
          targetOrgId = org._id
        }
      }
      
      // Méthode 2: Si l'utilisateur a une boutique, utiliser l'organizationId de la boutique
      if (!targetOrgId && user.boutiqueId) {
        const boutique = await boutiquesCollection.findOne({ _id: user.boutiqueId })
        if (boutique && boutique.organizationId) {
          targetOrgId = boutique.organizationId
        }
      }
      
      // Méthode 3: Chercher par email du propriétaire (si l'email correspond à un propriétaire d'organisation)
      if (!targetOrgId) {
        const orgInfo = orgMap.get(user.email)
        if (orgInfo) {
          targetOrgId = orgInfo.orgId
        }
      }
      
      // Méthode 4: Si l'utilisateur a un organizationId mais qu'il n'existe pas, chercher par similarité de nom/email
      if (!targetOrgId && user.organizationId) {
        // Vérifier si l'organizationId existe
        const orgExists = organizations.find(o => o._id.toString() === user.organizationId.toString())
        if (!orgExists) {
          // L'organizationId est invalide, on va le chercher autrement
          user.organizationId = null
        }
      }
      
      // Méthode 5: Pour les utilisateurs sans organisation, chercher s'ils ont des commandes/activités liées à une boutique
      if (!targetOrgId) {
        const ordersCollection = db.collection('orders')
        const order = await ordersCollection.findOne({ 
          $or: [
            { assignedToId: user._id },
            { boutiqueId: user.boutiqueId }
          ]
        })
        
        if (order && order.boutiqueId) {
          const boutique = await boutiquesCollection.findOne({ _id: order.boutiqueId })
          if (boutique && boutique.organizationId) {
            targetOrgId = boutique.organizationId
          }
        }
      }
      
      // Si on a trouvé une organisation, mettre à jour l'utilisateur
      if (targetOrgId) {
        await usersCollection.updateOne(
          { _id: user._id },
          { $set: { organizationId: targetOrgId } }
        )
        console.log(`   ✅ Utilisateur ${user.email} (${user.firstName} ${user.lastName}) → Organisation: ${organizations.find(o => o._id.toString() === targetOrgId.toString())?.name || 'N/A'}`)
        usersFixed++
      } else {
        console.log(`   ⚠️ Utilisateur ${user.email} (${user.firstName} ${user.lastName}) → Aucune organisation trouvée (sera ignoré)`)
      }
    }
    
    console.log(`\n📊 Utilisateurs: ${usersFixed} corrigé(s), ${usersSkipped} déjà correct(s)`)
    
    // 4. Corriger les boutiques : assigner organizationId basé sur leur propriétaire ou leurs utilisateurs
    console.log('\n\n🔧 Correction des boutiques...')
    const boutiques = await boutiquesCollection.find({}).toArray()
    let boutiquesFixed = 0
    let boutiquesSkipped = 0
    
    for (const boutique of boutiques) {
      // Si la boutique a déjà un organizationId correct, vérifier
      if (boutique.organizationId) {
        const org = organizations.find(o => o._id.toString() === boutique.organizationId.toString())
        if (org) {
          // Vérifier si la boutique est dans la liste des boutiques de l'organisation
          if (org.boutiqueIds && org.boutiqueIds.some(id => id.toString() === boutique._id.toString())) {
            boutiquesSkipped++
            continue
          }
        }
      }
      
      // Trouver l'organisation de la boutique
      let targetOrgId = null
      
      // Méthode 1: Chercher les utilisateurs de cette boutique et utiliser leur organizationId
      const boutiqueUsers = await usersCollection.find({ boutiqueId: boutique._id }).toArray()
      if (boutiqueUsers.length > 0) {
        // Prendre l'organizationId du premier utilisateur (ils devraient tous avoir le même)
        const userOrgId = boutiqueUsers[0].organizationId
        if (userOrgId) {
          targetOrgId = userOrgId
        }
      }
      
      // Méthode 2: Chercher dans les organisations qui ont cette boutique dans leur liste
      if (!targetOrgId) {
        for (const org of organizations) {
          if (org.boutiqueIds && org.boutiqueIds.some(id => id.toString() === boutique._id.toString())) {
            targetOrgId = org._id
            break
          }
        }
      }
      
      // Méthode 3: Chercher par les commandes de cette boutique
      if (!targetOrgId) {
        const ordersCollection = db.collection('orders')
        const order = await ordersCollection.findOne({ boutiqueId: boutique._id })
        
        if (order) {
          // Chercher l'utilisateur qui a créé ou assigné cette commande
          const orderUser = await usersCollection.findOne({ 
            $or: [
              { _id: order.assignedToId },
              { boutiqueId: boutique._id }
            ]
          })
          
          if (orderUser && orderUser.organizationId) {
            targetOrgId = orderUser.organizationId
          }
        }
      }
      
      // Si on a trouvé une organisation, mettre à jour la boutique
      if (targetOrgId) {
        await boutiquesCollection.updateOne(
          { _id: boutique._id },
          { $set: { organizationId: targetOrgId } }
        )
        console.log(`   ✅ Boutique ${boutique.name} → Organisation: ${organizations.find(o => o._id.toString() === targetOrgId.toString())?.name || 'N/A'}`)
        boutiquesFixed++
        
        // Mettre à jour aussi la liste des boutiques dans l'organisation
        await organizationsCollection.updateOne(
          { _id: targetOrgId },
          { $addToSet: { boutiqueIds: boutique._id } }
        )
      } else {
        console.log(`   ⚠️ Boutique ${boutique.name} → Aucune organisation trouvée (sera ignorée)`)
      }
    }
    
    console.log(`\n📊 Boutiques: ${boutiquesFixed} corrigée(s), ${boutiquesSkipped} déjà correcte(s)`)
    
    // 5. Gérer les utilisateurs et boutiques orphelins
    console.log('\n\n🔧 Gestion des éléments orphelins...')
    const usersWithoutOrg = await usersCollection.find({ 
      $or: [
        { organizationId: { $exists: false } },
        { organizationId: null }
      ]
    }).toArray()
    
    const boutiquesWithoutOrg = await boutiquesCollection.find({ 
      $or: [
        { organizationId: { $exists: false } },
        { organizationId: null }
      ]
    }).toArray()
    
    if (usersWithoutOrg.length > 0 || boutiquesWithoutOrg.length > 0) {
      console.log(`   📋 ${usersWithoutOrg.length} utilisateur(s) et ${boutiquesWithoutOrg.length} boutique(s) orphelin(s)`)
      
      // Créer une organisation par défaut pour les éléments orphelins
      const defaultOrgId = new ObjectId()
      const defaultOrg = {
        _id: defaultOrgId,
        name: 'Organisation par défaut (Orphelins)',
        contactEmail: 'admin@default.org',
        contactPhone: null,
        ownerId: null, // Sera mis à jour si on trouve un ADMIN parmi les orphelins
        boutiqueIds: [],
        settings: {
          lowStockThreshold: 10,
          commissionTemplate: 'default-tier',
          modules: ['stock', 'delivery', 'cashier']
        },
        createdAt: new Date(),
        updatedAt: new Date()
      }
      
      // Chercher un ADMIN parmi les utilisateurs orphelins pour en faire le propriétaire
      const orphanAdmin = usersWithoutOrg.find(u => u.role === 'ADMIN')
      if (orphanAdmin) {
        defaultOrg.ownerId = orphanAdmin._id
        defaultOrg.contactEmail = orphanAdmin.email
        defaultOrg.name = `Organisation de ${orphanAdmin.firstName} ${orphanAdmin.lastName}`
        console.log(`   👤 ${orphanAdmin.email} (${orphanAdmin.firstName} ${orphanAdmin.lastName}) sera le propriétaire`)
      }
      
      await organizationsCollection.insertOne(defaultOrg)
      console.log(`   ✅ Organisation par défaut créée: ${defaultOrg.name}`)
      
      // Assigner tous les utilisateurs orphelins à cette organisation
      for (const user of usersWithoutOrg) {
        await usersCollection.updateOne(
          { _id: user._id },
          { $set: { organizationId: defaultOrgId } }
        )
        console.log(`   ✅ Utilisateur ${user.email} → Organisation par défaut`)
      }
      
      // Assigner toutes les boutiques orphelines à cette organisation
      const orphanBoutiqueIds = []
      for (const boutique of boutiquesWithoutOrg) {
        await boutiquesCollection.updateOne(
          { _id: boutique._id },
          { $set: { organizationId: defaultOrgId } }
        )
        orphanBoutiqueIds.push(boutique._id)
        console.log(`   ✅ Boutique ${boutique.name} → Organisation par défaut`)
      }
      
      // Mettre à jour la liste des boutiques dans l'organisation
      if (orphanBoutiqueIds.length > 0) {
        await organizationsCollection.updateOne(
          { _id: defaultOrgId },
          { $set: { boutiqueIds: orphanBoutiqueIds } }
        )
      }
    }
    
    // 6. Vérification finale
    console.log('\n\n🔍 Vérification finale...')
    const finalUsersWithoutOrg = await usersCollection.countDocuments({ 
      $or: [
        { organizationId: { $exists: false } },
        { organizationId: null }
      ]
    })
    const finalBoutiquesWithoutOrg = await boutiquesCollection.countDocuments({ 
      $or: [
        { organizationId: { $exists: false } },
        { organizationId: null }
      ]
    })
    
    if (finalUsersWithoutOrg > 0) {
      console.log(`   ⚠️ ${finalUsersWithoutOrg} utilisateur(s) sans organizationId`)
    } else {
      console.log(`   ✅ Tous les utilisateurs ont un organizationId`)
    }
    
    if (finalBoutiquesWithoutOrg > 0) {
      console.log(`   ⚠️ ${finalBoutiquesWithoutOrg} boutique(s) sans organizationId`)
    } else {
      console.log(`   ✅ Toutes les boutiques ont un organizationId`)
    }
    
    console.log('\n✅ Correction terminée!')
    
  } catch (error) {
    console.error('❌ Erreur:', error)
  } finally {
    await client.close()
    console.log('\n🔌 Déconnecté de MongoDB')
  }
}

async function checkBoutiqueBelongsToOrg(boutiqueId, orgId, boutiquesCollection) {
  const boutique = await boutiquesCollection.findOne({ _id: boutiqueId })
  return boutique && boutique.organizationId && boutique.organizationId.toString() === orgId.toString()
}

// Exécuter le script
fixOrganizationIds().catch(console.error)
