"use client"
import React, { useEffect, useState, use } from 'react'
import Wrapper from '../../../../components/Wrapper'
import { ArrowLeft, Package, Building2, Save } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../../contexts/AuthContext';
interface WarehouseProduct {
  _id: string
  name: string
  description: string
  category: {
    name: string
  }
  currentStock: number
  unit: string
  imageUrl: string
  stockItems: {
    _id: string
    quantity: number
    boutique: {
      _id: string
      name: string
    }
  }[]
}

interface Boutique {
  _id: string
  name: string
  address: string
}

interface AssignmentPageProps {
  params: Promise<{
    id: string
  }>
}

const AssignmentPage = ({ params }: AssignmentPageProps) => {
  const resolvedParams = use(params)
  const router = useRouter()
  const { user } = useAuth()
  const [product, setProduct] = useState<WarehouseProduct | null>(null)
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [assignments, setAssignments] = useState<{[key: string]: number}>({})

  const fetchData = async () => {
    // Vérifier que l'ID existe avant de faire l'appel API
    if (!resolvedParams?.id) {
      console.error('ID du produit non défini')
      setLoading(false)
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const [productResponse, boutiquesResponse] = await Promise.all([
        fetch(`/api/warehouse/products/${resolvedParams.id}`, {
          headers: {
            ...(token && { 'Authorization': `Bearer ${token}` }),
          }
        }),
        fetch('/api/boutiques', {
          headers: {
            ...(token && { 'Authorization': `Bearer ${token}` }),
          }
        })
      ])

      if (productResponse.ok) {
        const productData = await productResponse.json()
        setProduct(productData)
      }

      if (boutiquesResponse.ok) {
        const boutiquesData = await boutiquesResponse.json()
        setBoutiques(boutiquesData)
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [resolvedParams.id])

  const handleQuantityChange = (boutiqueId: string, quantity: number) => {
    setAssignments(prev => ({
      ...prev,
      [boutiqueId]: quantity
    }))
  }

  const calculateAvailableStock = () => {
    if (!product) return 0
    const totalAssigned = product.stockItems.reduce((sum, item) => sum + item.quantity, 0)
    return product.currentStock - totalAssigned
  }

  const calculateTotalToAssign = () => {
    return Object.values(assignments).reduce((sum, qty) => sum + qty, 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    if (!user?._id) {
      toast.error('Utilisateur non connecté')
      setSubmitting(false)
      return
    }

    try {
      const assignmentsToCreate = Object.entries(assignments)
        .filter(([_, quantity]) => quantity > 0)

      if (assignmentsToCreate.length === 0) {
        toast.error('Veuillez sélectionner au moins une boutique avec une quantité')
        return
      }

      // Créer les affectations une par une
      let successCount = 0
      let errorCount = 0

      for (const [boutiqueId, quantity] of assignmentsToCreate) {
        try {
          const token = localStorage.getItem('auth_token')
          
          console.log('📤 Envoi affectation:', {
            warehouseProductId: resolvedParams.id,
            boutiqueId,
            quantity
          })
          
          const response = await fetch('/api/warehouse/assignments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token && { 'Authorization': `Bearer ${token}` }),
            },
            body: JSON.stringify({
              warehouseProductId: resolvedParams.id,
              boutiqueId,
              quantity
              // assignedById est maintenant géré automatiquement par l'API
            })
          })

          console.log('📥 Réponse affectation:', response.status, response.statusText)

          if (response.ok) {
            const result = await response.json()
            console.log('✅ Affectation créée:', result)
            successCount++
          } else {
            const error = await response.json()
            console.error('❌ Erreur affectation:', {
              status: response.status,
              statusText: response.statusText,
              error: error
            })
            toast.error(error.error || error.message || 'Erreur lors de l\'affectation')
            errorCount++
          }
        } catch (error) {
          console.error('❌ Erreur exception:', error)
          errorCount++
        }
      }

      if (successCount > 0) {
        toast.success(`${successCount} affectation(s) créée(s) avec succès`)
        router.push(`/warehouse/products/${resolvedParams.id}`)
      } else {
        toast.error('Erreur lors de la création des affectations')
      }

    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création des affectations')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Wrapper>
        <div className="flex justify-center items-center h-64">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      </Wrapper>
    )
  }

  if (!product) {
    return (
      <Wrapper>
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-base-content mb-4">
              Produit non trouvé
            </h1>
            <Link href="/warehouse" className="btn btn-primary">
              Retour au Grand Dépôt
            </Link>
          </div>
        </div>
      </Wrapper>
    )
  }

  const availableStock = calculateAvailableStock()
  const totalToAssign = calculateTotalToAssign()

  return (
    <Wrapper>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href={`/warehouse/products/${resolvedParams.id}`} className="btn btn-ghost btn-circle">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-base-content">
              Affecter aux boutiques
            </h1>
            <p className="text-base-content/70">
              {product.name} - Stock disponible: {availableStock} {product.unit}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Product Info */}
          <div className="lg:col-span-1">
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title mb-4">
                  <Package className="w-5 h-5" />
                  Informations produit
                </h2>
                
                <div className="flex items-start gap-4">
                  <img
                    src={product.imageUrl || '/placeholder-product.svg'}
                    alt={product.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold">{product.name}</h3>
                    <p className="text-sm text-base-content/70 mb-2">{product.description}</p>
                    <span className="badge badge-outline text-xs">{product.category?.name || 'Sans catégorie'}</span>
                  </div>
                </div>

                <div className="divider"></div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Stock total:</span>
                    <span className="font-semibold">{product.currentStock} {product.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Stock disponible:</span>
                    <span className="font-semibold text-primary">{availableStock} {product.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">À affecter:</span>
                    <span className={`font-semibold ${totalToAssign > availableStock ? 'text-error' : 'text-success'}`}>
                      {totalToAssign} {product.unit}
                    </span>
                  </div>
                </div>

                {totalToAssign > availableStock && (
                  <div className="alert alert-error mt-4">
                    <span>⚠️ Quantité à affecter supérieure au stock disponible</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Assignment Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit}>
              <div className="card bg-base-100 shadow-xl">
                <div className="card-body">
                  <h2 className="card-title mb-6">
                    <Building2 className="w-5 h-5" />
                    Affectation aux boutiques
                  </h2>

                  {boutiques.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-base-content/70 mb-4">Aucune boutique disponible</p>
                      <Link href="/boutiques/new" className="btn btn-primary">
                        Créer une boutique
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {boutiques.map(boutique => {
                        const currentStock = product.stockItems.find(item => item.boutique._id === boutique._id)
                        const assignedQuantity = assignments[boutique._id] || 0

                        return (
                          <div key={boutique._id} className="flex items-center gap-4 p-4 bg-base-200 rounded-lg">
                            <div className="flex-1">
                              <h3 className="font-semibold">{boutique.name}</h3>
                              <p className="text-sm text-base-content/70">{boutique.address}</p>
                              {currentStock && (
                                <p className="text-sm text-info">
                                  Stock actuel: {currentStock.quantity} {product.unit}
                                </p>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <label className="text-sm">Quantité:</label>
                              <input
                                type="number"
                                min="0"
                                max={availableStock}
                                className="input input-bordered w-24"
                                value={assignedQuantity}
                                onChange={(e) => handleQuantityChange(boutique._id, parseInt(e.target.value) || 0)}
                              />
                              <span className="text-sm text-base-content/70">{product.unit}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <div className="card-actions justify-end mt-6">
                    <Link href={`/warehouse/products/${resolvedParams.id}`} className="btn btn-ghost">
                      Annuler
                    </Link>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={submitting || totalToAssign === 0 || totalToAssign > availableStock}
                    >
                      {submitting ? (
                        <span className="loading loading-spinner loading-sm"></span>
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          Créer les affectations
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Wrapper>
  )
}

export default AssignmentPage
