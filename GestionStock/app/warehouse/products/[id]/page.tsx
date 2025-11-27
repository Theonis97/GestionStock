"use client"
import React, { useEffect, useState, use } from 'react'
import Wrapper from '../../../components/Wrapper'
import { ArrowLeft, Edit, Package, Truck, BarChart3 } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
interface WarehouseProduct {
  _id: string
  name: string
  description: string
  category: {
    _id: string
    name: string
  }
  currentStock: number
  minStock: number
  maxStock: number
  unit: string
  imageUrl: string
  createdAt: string
  stockItems: {
    _id: string
    quantity: number
    boutique: {
      _id: string
      name: string
    }
  }[]
  assignments: {
    _id: string
    quantity: number
    status: string
    boutique: {
      _id: string
      name: string
    }
    createdAt: string
  }[]
}

interface WarehouseProductPageProps {
  params: Promise<{
    id: string
  }>
}


const WarehouseProductPage = ({ params }: WarehouseProductPageProps) => {
  const resolvedParams = use(params)
  const [product, setProduct] = useState<WarehouseProduct | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    // Vérifier que l'ID existe avant de faire l'appel API
    if (!resolvedParams?.id) {
      console.error('ID du produit non défini')
      setLoading(false)
      return
    }

    try {
      const productRes = await fetch(`/api/warehouse/products/${resolvedParams.id}`)

      if (productRes.ok) {
        const productData = await productRes.json()
        setProduct(productData)
      } else {
        toast.error('Erreur lors du chargement du produit')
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

  const getStockStatus = (current: number, min: number, max: number) => {
    if (current <= min) return { class: 'badge-error', text: 'Stock faible', color: 'text-error' }
    if (current >= max) return { class: 'badge-success', text: 'Stock plein', color: 'text-success' }
    return { class: 'badge-warning', text: 'Stock normal', color: 'text-warning' }
  }

  const getAssignmentStatus = (status: string) => {
    const statusMap = {
      'PENDING': { class: 'badge-warning', text: 'En attente' },
      'APPROVED': { class: 'badge-info', text: 'Approuvé' },
      'DELIVERED': { class: 'badge-success', text: 'Livré' },
      'CANCELLED': { class: 'badge-error', text: 'Annulé' }
    }
    return statusMap[status as keyof typeof statusMap] || { class: 'badge-neutral', text: status }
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

  const stockStatus = getStockStatus(product.currentStock, product.minStock, product.maxStock)
  const totalAssigned = product.stockItems.reduce((sum, item) => sum + item.quantity, 0)
  const availableStock = product.currentStock - totalAssigned

  return (
    <Wrapper>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/warehouse" className="btn btn-ghost btn-circle">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-base-content">
              {product.name}
            </h1>
            <p className="text-base-content/70">
              Gestion du produit dans le grand dépôt
            </p>
          </div>
          <Link href={`/warehouse/products/${product._id}/edit`} className="btn btn-primary">
            <Edit className="w-5 h-5" />
            Modifier
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Product Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info Card */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <div className="flex items-start gap-6">
                  <img
                    src={product.imageUrl || '/placeholder-product.svg'}
                    alt={product.name}
                    className="w-32 h-32 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h2 className="card-title mb-2">{product.name}</h2>
                    <p className="text-base-content/70 mb-4">{product.description}</p>
                    
                    <div className="flex items-center gap-2 mb-4">
                      <span className="badge badge-outline">{product.category?.name || 'Sans catégorie'}</span>
                      <span className={`badge ${stockStatus.class}`}>
                        {stockStatus.text}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-base-content/70">Stock actuel:</span>
                        <div className={`font-semibold ${stockStatus.color}`}>
                          {product.currentStock} {product.unit}
                        </div>
                      </div>
                      <div>
                        <span className="text-base-content/70">Stock min:</span>
                        <div className="font-semibold">{product.minStock} {product.unit}</div>
                      </div>
                      <div>
                        <span className="text-base-content/70">Stock max:</span>
                        <div className="font-semibold">{product.maxStock} {product.unit}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stock Distribution */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h3 className="card-title mb-4">
                  <Package className="w-5 h-5" />
                  Répartition du stock
                </h3>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="stat bg-base-200 rounded-lg">
                    <div className="stat-title">Stock disponible</div>
                    <div className="stat-value text-primary">{availableStock} {product.unit}</div>
                  </div>
                  <div className="stat bg-base-200 rounded-lg">
                    <div className="stat-title">Stock assigné</div>
                    <div className="stat-value text-info">{totalAssigned} {product.unit}</div>
                  </div>
                </div>

                {product.stockItems.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="table table-zebra">
                      <thead>
                        <tr>
                          <th>Boutique</th>
                          <th>Quantité</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {product.stockItems.map((item, index) => (
                          <tr key={item._id || `stock-item-${index}`}>
                            <td>{item.boutique.name}</td>
                            <td>{item.quantity} {product.unit}</td>
                            <td>
                              <Link 
                                href={`/warehouse/products/${product._id}/assign?boutique=${item.boutique._id}`}
                                className="btn btn-sm btn-outline"
                              >
                                Réassigner
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-base-content/70">
                    Aucun stock assigné aux boutiques
                  </div>
                )}
              </div>
            </div>

            {/* Recent Assignments */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h3 className="card-title mb-4">
                  <Truck className="w-5 h-5" />
                  Affectations récentes
                </h3>
                
                {product.assignments.length > 0 ? (
                  <div className="space-y-3">
                    {product.assignments.slice(0, 5).map((assignment, index) => {
                      const statusInfo = getAssignmentStatus(assignment.status)
                      return (
                        <div key={assignment._id || `assignment-${index}`} className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
                          <div>
                            <div className="font-semibold">{assignment.boutique.name}</div>
                            <div className="text-sm text-base-content/70">
                              {assignment.quantity} {product.unit} • {new Date(assignment.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <span className={`badge ${statusInfo.class}`}>
                            {statusInfo.text}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-base-content/70">
                    Aucune affectation récente
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h3 className="card-title mb-4">Actions rapides</h3>
                
                <div className="space-y-3">
                  <Link 
                    href={`/warehouse/products/${product._id}/assign`}
                    className="btn btn-primary w-full"
                  >
                    <Truck className="w-5 h-5" />
                    Affecter aux boutiques
                  </Link>
                  
                  
                  <Link 
                    href={`/warehouse/products/${product._id}/stock`}
                    className="btn btn-outline w-full"
                  >
                    <BarChart3 className="w-5 h-5" />
                    Historique du stock
                  </Link>
                  
                  <Link 
                    href={`/warehouse/products/${product._id}/edit`}
                    className="btn btn-outline w-full"
                  >
                    <Edit className="w-5 h-5" />
                    Modifier le produit
                  </Link>
                </div>
              </div>
            </div>

            {/* Stock Status */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h3 className="card-title mb-4">État du stock</h3>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Stock actuel</span>
                    <span className={`font-semibold ${stockStatus.color}`}>
                      {product.currentStock} {product.unit}
                    </span>
                  </div>
                  
                  <div className="w-full bg-base-300 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        product.currentStock <= product.minStock ? 'bg-error' :
                        product.currentStock >= product.maxStock ? 'bg-success' : 'bg-warning'
                      }`}
                      style={{ 
                        width: `${Math.min(100, (product.currentStock / product.maxStock) * 100)}%` 
                      }}
                    ></div>
                  </div>
                  
                  <div className="flex justify-between text-sm text-base-content/70">
                    <span>{product.minStock} min</span>
                    <span>{product.maxStock} max</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </Wrapper>
  )
}

export default WarehouseProductPage
