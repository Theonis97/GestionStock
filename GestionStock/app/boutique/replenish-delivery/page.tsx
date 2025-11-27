"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { UserPlus, Truck, Package, ArrowLeft, Send, Eye, TrendingUp } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import ProductImage from '../../components/ProductImage'

interface DeliveryPerson {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  isActive: boolean
  boutique: {
    id: string
    name: string
  }
}

interface BoutiqueProduct {
  _id?: string
  id?: string
  quantity: number
  warehouseProduct: {
    _id?: string
    id?: string
    name: string
    description: string
    unit: string
    imageUrl: string
    category: {
      name: string
    }
  }
}

interface DeliveryPersonStock {
  id: string
  quantity: number
  deliveryPerson: {
    id: string
    firstName: string
    lastName: string
  }
  warehouseProduct: {
    id: string
    name: string
    unit: string
    imageUrl: string
  }
  createdAt: string
}

const ReplenishDeliveryPage = () => {
  const { user } = useAuth()
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([])
  const [boutiqueProducts, setBoutiqueProducts] = useState<BoutiqueProduct[]>([])
  const [deliveryPersonStocks, setDeliveryPersonStocks] = useState<DeliveryPersonStock[]>([])
  const [loading, setLoading] = useState(true)
  const [showReplenishModal, setShowReplenishModal] = useState(false)
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState<DeliveryPerson | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<BoutiqueProduct | null>(null)
  const [replenishQuantity, setReplenishQuantity] = useState(1)
  const [replenishNotes, setReplenishNotes] = useState('')

  const fetchData = async () => {
    try {
      if (!user?.boutiqueId) return

      const [deliveryPersonsRes, boutiqueProductsRes, deliveryStocksRes] = await Promise.all([
        fetch(`/api/users?role=LIVREUR&boutiqueId=${user.boutiqueId}`),
        fetch(`/api/boutiques/${user.boutiqueId}/stock`),
        fetch(`/api/delivery-persons/stock?boutiqueId=${user.boutiqueId}`)
      ])

      if (deliveryPersonsRes.ok) {
        const deliveryPersonsData = await deliveryPersonsRes.json()
        setDeliveryPersons(deliveryPersonsData)
      }

      if (boutiqueProductsRes.ok) {
        const boutiqueProductsData = await boutiqueProductsRes.json()
        console.log('📦 Produits de la boutique chargés:', boutiqueProductsData.length)
        console.log('📦 Premier produit:', boutiqueProductsData[0])
        setBoutiqueProducts(boutiqueProductsData)
      } else {
        console.error('❌ Erreur lors du chargement des produits:', boutiqueProductsRes.status)
      }

      if (deliveryStocksRes.ok) {
        const deliveryStocksData = await deliveryStocksRes.json()
        setDeliveryPersonStocks(deliveryStocksData)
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
  }, [user])

  const handleReplenishDelivery = (deliveryPerson: DeliveryPerson) => {
    setSelectedDeliveryPerson(deliveryPerson)
    setSelectedProduct(null)
    setReplenishQuantity(1)
    setReplenishNotes('')
    setShowReplenishModal(true)
  }

  const handleSubmitReplenishment = async () => {
    if (!selectedDeliveryPerson || !selectedProduct) return

    try {
      const deliveryPersonId = selectedDeliveryPerson._id || selectedDeliveryPerson.id
      const productId = selectedProduct.warehouseProduct._id || selectedProduct.warehouseProduct.id
      
      if (!deliveryPersonId || !productId) {
        toast.error('ID manquant pour le livreur ou le produit')
        return
      }

      const response = await fetch(`/api/delivery-persons/${deliveryPersonId}/replenish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: productId,
          quantity: replenishQuantity,
          notes: replenishNotes,
          source: 'BOUTIQUE',
          boutiqueId: user?.boutiqueId
        }),
      })

      if (response.ok) {
        toast.success('Livreur réapprovisionné avec succès!')
        setShowReplenishModal(false)
        setSelectedDeliveryPerson(null)
        setSelectedProduct(null)
        fetchData() // Rafraîchir les données
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors du réapprovisionnement')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du réapprovisionnement')
    }
  }

  const getDeliveryPersonStock = (deliveryPersonId: string) => {
    return deliveryPersonStocks.filter(stock => 
      stock.deliveryPerson._id === deliveryPersonId || 
      stock.deliveryPerson.id === deliveryPersonId
    )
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
            <UserPlus className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Réapprovisionner un Livreur</h1>
              <p className="text-base-content/70">Donner du stock à vos livreurs</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-primary">
              <Truck className="w-8 h-8" />
            </div>
            <div className="stat-title">Livreurs Actifs</div>
            <div className="stat-value text-primary">
              {deliveryPersons.filter(p => p.isActive).length}
            </div>
            <div className="stat-desc">Disponibles</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-info">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">Produits Disponibles</div>
            <div className="stat-value text-info">
              {boutiqueProducts.filter(p => p.quantity > 0).length}
            </div>
            <div className="stat-desc">En stock</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-success">
              <TrendingUp className="w-8 h-8" />
            </div>
            <div className="stat-title">Réapprovisionnements</div>
            <div className="stat-value text-success">
              {deliveryPersonStocks.length}
            </div>
            <div className="stat-desc">Effectués</div>
          </div>
        </div>

        {/* Delivery Persons List */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Vos Livreurs</h2>
            
            {deliveryPersons.length === 0 ? (
              <div className="text-center py-8">
                <Truck className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
                <p className="text-base-content/70">Aucun livreur dans votre boutique</p>
                <p className="text-sm text-base-content/50 mb-4">
                  Créez un livreur ou demandez à l'administrateur d'en assigner un
                </p>
                <Link 
                  href="/boutique/create-delivery"
                  className="btn btn-primary"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Créer un Livreur
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {deliveryPersons.map((person, index) => {
                  const personStocks = getDeliveryPersonStock(person._id || person.id)
                  return (
                    <div key={person._id || person.id || `person-${index}`} className="card bg-base-200 shadow-sm">
                      <div className="card-body">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-4">
                            <div className="avatar placeholder">
                              <div className="bg-primary text-primary-content rounded-full w-16">
                                <span className="text-xl font-bold">
                                  {person.firstName[0]}{person.lastName[0]}
                                </span>
                              </div>
                            </div>
                            <div>
                              <h3 className="card-title text-lg">
                                {person.firstName} {person.lastName}
                              </h3>
                              <p className="text-sm text-base-content/70">{person.email}</p>
                              <p className="text-sm text-base-content/70">{person.phone}</p>
                              <span className={`badge ${person.isActive ? 'badge-success' : 'badge-error'}`}>
                                {person.isActive ? 'Actif' : 'Inactif'}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              className="btn btn-sm btn-info"
                              onClick={() => {/* Voir stock */}}
                            >
                              <Eye className="w-4 h-4" />
                              Voir Stock
                            </button>
                            <button 
                              className="btn btn-sm btn-primary"
                              onClick={() => handleReplenishDelivery(person)}
                              disabled={!person.isActive}
                            >
                              <UserPlus className="w-4 h-4" />
                              Réapprovisionner
                            </button>
                          </div>
                        </div>

                        {/* Current Stock */}
                        {personStocks.length > 0 && (
                          <div className="mt-4">
                            <h4 className="font-medium mb-2">Stock Actuel :</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                              {personStocks.slice(0, 3).map((stock, stockIndex) => (
                                <div key={stock._id || stock.id || `stock-${stockIndex}`} className="flex items-center gap-2 p-2 bg-base-100 rounded">
                                  <ProductImage 
                                    src={stock.warehouseProduct.imageUrl} 
                                    alt={stock.warehouseProduct.name}
                                    heightClass="h-8"
                                    widthClass="w-8"
                                  />
                                  <div className="flex-1">
                                    <p className="text-sm font-medium">{stock.warehouseProduct.name}</p>
                                    <p className="text-xs text-base-content/70">
                                      {stock.quantity} {stock.warehouseProduct.unit}
                                    </p>
                                  </div>
                                </div>
                              ))}
                              {personStocks.length > 3 && (
                                <div className="flex items-center justify-center p-2 bg-base-100 rounded">
                                  <p className="text-sm text-base-content/70">
                                    +{personStocks.length - 3} autres
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Replenish Modal */}
        {showReplenishModal && selectedDeliveryPerson && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Réapprovisionner un Livreur</h2>
                <button 
                  onClick={() => setShowReplenishModal(false)}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    Livreur: <strong>{selectedDeliveryPerson.firstName} {selectedDeliveryPerson.lastName}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Produit à donner *</label>
                  <select 
                    className="select select-bordered w-full"
                    value={selectedProduct?.warehouseProduct._id?.toString() || ''}
                    onChange={(e) => {
                      const selectedId = e.target.value
                      const product = boutiqueProducts.find(p => 
                        p.warehouseProduct._id?.toString() === selectedId || 
                        p.warehouseProduct.id?.toString() === selectedId
                      )
                      setSelectedProduct(product || null)
                    }}
                  >
                    <option value="">Sélectionner un produit</option>
                    {boutiqueProducts
                      .filter(p => p.quantity > 0)
                      .map((product, productIndex) => {
                        const productId = product.warehouseProduct._id?.toString() || product.warehouseProduct.id?.toString() || `product-${productIndex}`
                        return (
                          <option key={productId} value={product.warehouseProduct._id?.toString() || product.warehouseProduct.id?.toString() || ''}>
                            {product.warehouseProduct.name} - Stock: {product.quantity} {product.warehouseProduct.unit}
                          </option>
                        )
                      })}
                  </select>
                </div>

                {selectedProduct && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Quantité à donner *</label>
                    <input 
                      type="number" 
                      className="input input-bordered w-full"
                      min="1"
                      max={selectedProduct.quantity}
                      value={replenishQuantity}
                      onChange={(e) => setReplenishQuantity(parseInt(e.target.value) || 1)}
                      placeholder="Quantité à donner"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Maximum disponible: {selectedProduct.quantity} {selectedProduct.warehouseProduct.unit}
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-2">Notes</label>
                  <textarea 
                    className="textarea textarea-bordered w-full"
                    placeholder="Ajoutez des notes sur cette réapprovisionnement..."
                    value={replenishNotes}
                    onChange={(e) => setReplenishNotes(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setShowReplenishModal(false)}
                  className="btn btn-ghost flex-1"
                >
                  Annuler
                </button>
                <button 
                  onClick={handleSubmitReplenishment}
                  className="btn btn-primary flex-1"
                  disabled={!selectedProduct || replenishQuantity <= 0}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Réapprovisionner
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Wrapper>
  )
}

export default ReplenishDeliveryPage
