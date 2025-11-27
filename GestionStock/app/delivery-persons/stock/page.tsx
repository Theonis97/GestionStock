"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { Package, Plus, AlertTriangle, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import ProductImage from '../../components/ProductImage'

interface DeliveryPersonStock {
  id: string
  quantity: number
  reservedQuantity: number
  warehouseProduct: {
    id: string
    name: string
    imageUrl: string
    unit: string
    price: number
    category: {
      name: string
    }
  }
}

const DeliveryPersonStockPage = () => {
  const { user } = useAuth()
  const [stock, setStock] = useState<DeliveryPersonStock[]>([])
  const [loading, setLoading] = useState(true)

  const fetchStock = async () => {
    try {
      console.log('🔍 Fetching stock for user:', user?._id, user?.role)
      
      if (!user?._id) {
        console.error('❌ User ID not available')
        toast.error('Utilisateur non connecté')
        setLoading(false)
        return
      }

      if (user?.role !== 'LIVREUR') {
        console.error('❌ User is not a delivery person:', user?.role)
        toast.error('Accès non autorisé - Rôle livreur requis')
        setLoading(false)
        return
      }

      const response = await fetch(`/api/delivery-persons/${user._id}/stock`)
      console.log('📡 API Response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📦 Stock data received:', data)
        setStock(data)
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('❌ API Error:', response.status, errorData)
        toast.error(`Erreur lors du chargement du stock: ${errorData.error || response.statusText}`)
      }
    } catch (error) {
      console.error('❌ Fetch error:', error)
      toast.error('Erreur lors du chargement du stock')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    console.log('🔄 useEffect triggered - User:', user)
    if (user?._id) {
      fetchStock()
    } else {
      console.log('⏳ Waiting for user data...')
      setLoading(false)
    }
  }, [user?._id])

  const availableQuantity = (item: DeliveryPersonStock) => item.quantity - item.reservedQuantity

  if (loading) {
    return (
      <Wrapper>
        <div className="flex items-center justify-center h-64">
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
            <Package className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">Mon Stock Personnel</h1>
          </div>
          <button 
            onClick={fetchStock}
            className="btn btn-primary"
          >
            <RefreshCw className="w-4 h-4" />
            Actualiser
          </button>
        </div>

        {/* Stock Alert */}
        {stock.some(item => availableQuantity(item) < 5) && (
          <div className="card bg-warning/10 border-warning shadow">
            <div className="card-body">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="w-6 h-6 text-warning" />
                <h2 className="card-title text-warning">Stock Faible</h2>
              </div>
              <p className="text-warning">
                Vous avez des produits avec un stock faible. Considérez faire une demande de réapprovisionnement.
              </p>
            </div>
          </div>
        )}

        {/* Stock List */}
        {stock.length === 0 ? (
          <div className="card bg-base-100 shadow">
            <div className="card-body text-center">
              <Package className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Aucun stock assigné</h3>
              <p className="text-base-content/70 mb-4">
                Vous n'avez pas encore de stock assigné. Contactez votre gestionnaire pour obtenir des produits.
              </p>
              <div className="text-sm text-base-content/50">
                <p>💡 <strong>Comment obtenir du stock :</strong></p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Demandez à votre gestionnaire de boutique de vous réapprovisionner</li>
                  <li>Faites une demande de réapprovisionnement via le menu</li>
                  <li>Contactez l'administrateur si nécessaire</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <h2 className="card-title mb-4">Stock Disponible</h2>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Catégorie</th>
                      <th>Stock Total</th>
                      <th>Réservé</th>
                      <th>Disponible</th>
                      <th>Prix Unitaire</th>
                      <th>Valeur Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stock.map((item) => {
                      const available = availableQuantity(item)
                      const isLowStock = available < 5
                      return (
                        <tr key={item.id} className={isLowStock ? 'bg-warning/10' : ''}>
                          <td>
                            <div className="flex items-center gap-3">
                              <ProductImage 
                                src={item.warehouseProduct.imageUrl}
                                alt={item.warehouseProduct.name}
                                heightClass="h-10"
                                widthClass="w-10"
                              />
                              <div>
                                <div className="font-semibold">{item.warehouseProduct.name}</div>
                                <div className="text-sm text-base-content/70">
                                  {item.warehouseProduct.unit}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-outline">
                              {item.warehouseProduct.category?.name || 'Sans catégorie'}
                            </span>
                          </td>
                          <td>
                            <span className="font-semibold">{item.quantity}</span>
                          </td>
                          <td>
                            <span className="text-warning">{item.reservedQuantity}</span>
                          </td>
                          <td>
                            <span className={`font-semibold ${isLowStock ? 'text-warning' : 'text-success'}`}>
                              {available}
                            </span>
                            {isLowStock && (
                              <AlertTriangle className="w-4 h-4 text-warning inline ml-1" />
                            )}
                          </td>
                          <td>
                            {item.warehouseProduct.price.toLocaleString()} FCFA
                          </td>
                          <td>
                            <span className="font-semibold text-primary">
                              {(available * item.warehouseProduct.price).toLocaleString()} FCFA
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <a href="/delivery-persons/replenishment" className="card bg-base-100 shadow hover:shadow-lg transition-shadow">
            <div className="card-body">
              <div className="flex items-center gap-3">
                <Plus className="w-8 h-8 text-success" />
                <div>
                  <h3 className="card-title">Demande de Réapprovisionnement</h3>
                  <p className="text-base-content/70">Demander plus de stock pour vos produits</p>
                </div>
              </div>
            </div>
          </a>

          <a href="/delivery-persons/returns" className="card bg-base-100 shadow hover:shadow-lg transition-shadow">
            <div className="card-body">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-warning" />
                <div>
                  <h3 className="card-title">Retour de Produits</h3>
                  <p className="text-base-content/70">Retourner des produits non livrés ou défectueux</p>
                </div>
              </div>
            </div>
          </a>
        </div>
      </div>
    </Wrapper>
  )
}

export default DeliveryPersonStockPage
