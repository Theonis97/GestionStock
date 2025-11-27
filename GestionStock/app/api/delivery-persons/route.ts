import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { UserRole } from '@/lib/models'
import { buildOrganizationFilter } from '@/lib/tenant'

// GET /api/delivery-persons - Récupérer tous les livreurs
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    
    // Seuls les admins et gestionnaires de stock peuvent voir tous les livreurs
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.GESTIONNAIRE_STOCK) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }

    const deliveryPersonsFilter = buildOrganizationFilter(user, {
      role: UserRole.LIVREUR,
      isActive: true 
    })
    const deliveryPersons = await mongoClient.users.find(deliveryPersonsFilter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations de boutique
    const enrichedDeliveryPersons = await Promise.all(
      deliveryPersons.map(async (person) => {
        let boutique = null
        if (person.boutiqueId) {
          const boutiqueFilter = buildOrganizationFilter(user, { _id: person.boutiqueId })
          boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
        }

        return {
          _id: person._id.toString(),
          firstName: person.firstName,
          lastName: person.lastName,
          email: person.email,
          phone: person.phone,
          licenseNumber: person.licenseNumber,
          vehicleType: person.vehicleType,
          vehiclePlate: person.vehiclePlate,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name,
            address: boutique.address
          } : null,
          isActive: person.isActive,
          createdAt: person.createdAt,
          updatedAt: person.updatedAt
        }
      })
    )

    return NextResponse.json(enrichedDeliveryPersons)
  } catch (error) {
    console.error('Erreur lors de la récupération des livreurs:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des livreurs' },
      { status: 500 }
    )
  }
}
