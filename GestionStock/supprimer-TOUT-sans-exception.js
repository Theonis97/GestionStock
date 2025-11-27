const { MongoClient } = require('mongodb');

const uri = "mongodb://localhost:27017";
const dbName = "intech-stock";

async function supprimerToutSansException() {
    const client = new MongoClient(uri);
    try {
        await client.connect();
        console.log("✅ Connecté à MongoDB\n");
        
        const db = client.db(dbName);

        console.log("🔥🔥🔥 SUPPRESSION ABSOLUE DE TOUT 🔥🔥🔥");
        console.log("⚠️  TOUTES LES DONNÉES VONT ÊTRE SUPPRIMÉES ⚠️\n");
        
        // Liste de TOUTES les collections possibles
        const allCollections = [
            // Transactions
            'orders',
            'payments',
            'dailyClosures',
            'clients',
            'activities',
            'notifications',
            'deliveries',
            'transactions',
            'sessions',
            
            // Stock et produits
            'warehouseAssignments',
            'stockItems',
            'warehouseProducts',
            'categories',
            'products',
            
            // Zones et livreurs
            'deliveryZones',
            'replenishmentRequests',
            'returns',
            
            // UTILISATEURS ET BOUTIQUES (TOUT !)
            'users',
            'boutiques',
            
            // Autres
            'settings',
            'logs',
            'whatsappConfig'
        ];

        let totalDeleted = 0;
        let deletedDetails = {};

        console.log("🗑️  Suppression en cours...\n");

        for (const collectionName of allCollections) {
            try {
                const result = await db.collection(collectionName).deleteMany({});
                if (result.deletedCount > 0) {
                    console.log(`✅ ${collectionName.padEnd(30)} : ${result.deletedCount} supprimé(s)`);
                    deletedDetails[collectionName] = result.deletedCount;
                    totalDeleted += result.deletedCount;
                }
            } catch (error) {
                // Collection n'existe pas, on continue
            }
        }
        
        console.log("\n" + "=".repeat(60));
        console.log(`🔥 TOTAL : ${totalDeleted} document(s) COMPLÈTEMENT SUPPRIMÉ(S) ! 🔥`);
        console.log("=".repeat(60));
        
        console.log("\n📊 DÉTAILS :");
        for (const [collection, count] of Object.entries(deletedDetails)) {
            console.log(`   - ${collection} : ${count}`);
        }
        
        console.log("\n\n⚠️⚠️⚠️ ATTENTION ⚠️⚠️⚠️");
        console.log("=".repeat(60));
        console.log("TOUT A ÉTÉ SUPPRIMÉ !");
        console.log("- ❌ Utilisateurs (Admin, Promesse, Jade, etc.)");
        console.log("- ❌ Boutiques (Intech Gabon, Madame Solde)");
        console.log("- ❌ Produits");
        console.log("- ❌ Catégories");
        console.log("- ❌ Commandes");
        console.log("- ❌ Tout le reste");
        console.log("=".repeat(60));
        
        console.log("\n🔄 VOUS DEVEZ MAINTENANT :");
        console.log("   1. Créer un nouvel utilisateur ADMIN");
        console.log("   2. Créer des boutiques");
        console.log("   3. Créer des utilisateurs (caissières, livreurs)");
        console.log("   4. Créer des produits");
        console.log("   5. Recommencer la configuration\n");
        
        console.log("🚀 Redémarrez le serveur : npm run dev");
        console.log("🔄 Allez sur : http://localhost:3000/register");
        console.log("   Pour créer votre premier compte ADMIN\n");

    } catch (error) {
        console.error("❌ Erreur:", error);
    } finally {
        await client.close();
    }
}

supprimerToutSansException();

