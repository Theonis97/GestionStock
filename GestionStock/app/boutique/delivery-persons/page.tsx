"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { Truck, UserPlus, Eye, Phone, Mail, Car, ArrowLeft, Plus } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
interface DeliveryPerson {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  licenseNumber: string
  vehicleType: string
  vehiclePlate: string
  isActive: boolean
  createdAt: string
  boutique: {
    id: string
    name: string
  }
}

const BoutiqueDeliveryPersonsPage = () => {
  const { user } = useAuth()
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDeliveryPersons = async () => {
    try {
      if (!user?.boutiqueId) return

      const response = await fetch(`/api/users?role=LIVREUR&boutiqueId=${user.boutiqueId}`)
      if (response.ok) {
        const data = await response.json()
        setDeliveryPersons(data)
      } else {
        toast.error('Erreur lors du chargement des livreurs')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des livreurs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDeliveryPersons()
  }, [user])

  const getVehicleTypeLabel = (type: string) => {
    switch (type) {
      case 'MOTO': return 'Moto'
      case 'VOITURE': return 'Voiture'
      case 'CAMION': return 'Camion'
      case 'VAN': return 'Van'
      default: return type
    }
  }

  if (loading) {
    return (
      <Wrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="loading loading-spinner loading-lg"></div>
        </div>
      </Wrapper>
    )
  }

  return (
    <Wrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Link 
              href="/"
              className="btn btn-ghost btn-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Retour
            </Link>
            <Truck className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Mes Livreurs</h1>
              <p className="text-base-content/70">Gestion des livreurs de votre boutique</p>
            </div>
          </div>
          <Link 
            href="/boutique/create-delivery"
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nouveau Livreur
          </Link>
        </div>

        {/* Stats Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-primary">
              <Truck className="w-8 h-8" />
            </div>
            <div className="stat-title">Total Livreurs</div>
            <div className="stat-value text-primary">{deliveryPersons.length}</div>
            <div className="stat-desc">Actifs et inactifs</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-success">
              <Truck className="w-8 h-8" />
            </div>
            <div className="stat-title">Livreurs Actifs</div>
            <div className="stat-value text-success">
              {deliveryPersons.filter(p => p.isActive).length}
            </div>
            <div className="stat-desc">En service</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-warning">
              <Truck className="w-8 h-8" />
            </div>
            <div className="stat-title">Livreurs Inactifs</div>
            <div className="stat-value text-warning">
              {deliveryPersons.filter(p => !p.isActive).length}
            </div>
            <div className="stat-desc">Hors service</div>
          </div>
        </div>

        {/* Delivery Persons Table */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Liste des Livreurs</h2>
            
            {deliveryPersons.length === 0 ? (
              <div className="text-center py-8">
                <Truck className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
                <p className="text-base-content/70">Aucun livreur assigné à votre boutique</p>
                <p className="text-sm text-base-content/50 mb-4">
                  Les livreurs peuvent être créés par vous ou assignés par l'administrateur
                </p>
                <Link 
                  href="/boutique/create-delivery"
                  className="btn btn-primary"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Créer le Premier Livreur
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Livreur</th>
                      <th>Contact</th>
                      <th>Véhicule</th>
                      <th>Statut</th>
                      <th>Date d'ajout</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deliveryPersons.map((person, index) => (
                      <tr key={person._id || person.id || `person-${index}`}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="avatar placeholder">
                              <div className="bg-primary text-primary-content rounded-full w-12">
                                <span className="text-lg font-bold">
                                  {person.firstName[0]}{person.lastName[0]}
                                </span>
                              </div>
                            </div>
                            <div>
                              <p className="font-medium">
                                {person.firstName} {person.lastName}
                              </p>
                              <p className="text-sm text-base-content/70">
                                ID: {(person._id || person.id || '').toString().slice(0, 8)}...
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-sm">
                              <Mail className="w-4 h-4" />
                              {person.email}
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <Phone className="w-4 h-4" />
                              {person.phone}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-sm">
                              <Car className="w-4 h-4" />
                              {getVehicleTypeLabel(person.vehicleType)}
                            </div>
                            <div className="text-sm text-base-content/70">
                              {person.vehiclePlate}
                            </div>
                            <div className="text-xs text-base-content/50">
                              Permis: {person.licenseNumber}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${person.isActive ? 'badge-success' : 'badge-error'}`}>
                            {person.isActive ? 'Actif' : 'Inactif'}
                          </span>
                        </td>
                        <td>
                          <div className="text-sm">
                            {new Date(person.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button 
                              className="btn btn-sm btn-info"
                              onClick={() => {/* Voir détails */}}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button 
                              className="btn btn-sm btn-warning"
                              onClick={() => {/* Modifier */}}
                            >
                              Modifier
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Info Card */}
        <div className="card bg-info/10 border-info shadow">
          <div className="card-body">
            <h3 className="card-title text-info">Information</h3>
            <p className="text-sm">
              Les livreurs peuvent être créés directement par vous ou assignés à votre boutique par l'administrateur. 
              Tous les livreurs listés ici sont associés à votre boutique et peuvent recevoir des commandes.
            </p>
          </div>
        </div>
      </div>
    </Wrapper>
  )
}

export default BoutiqueDeliveryPersonsPage
