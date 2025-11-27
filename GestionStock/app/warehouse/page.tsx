"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../components/Wrapper'
import { Package, Plus, Search, ArrowRight } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState'
import { useAuth } from '../contexts/AuthContext';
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
  numberOfCartons: number
  piecesPerCarton: number
  createdAt: string
}

const WarehousePage = () => {
  const { user } = useAuth()
  const [products, setProducts] = useState<WarehouseProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [categories, setCategories] = useState<{_id: string, name: string}[]>([])

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/warehouse/products', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      })
      if (response.ok) {
        const data = await response.json()
        setProducts(data)
      } else {
        const errorText = await response.text()
        console.error('Erreur API produits:', response.status, errorText)
        toast.error('Erreur lors du chargement des produits')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des produits')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      if (user?.email) {
        const token = localStorage.getItem('auth_token')
        const response = await fetch(`/api/categories?email=${user.email}`, {
          headers: {
            ...(token && { 'Authorization': `Bearer ${token}` }),
          },
        })
        if (response.ok) {
          const data = await response.json()
          setCategories(data)
        } else {
          console.error('Erreur API catégories:', response.status)
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement des catégories:', error)
    }
  }

  useEffect(() => {
    fetchProducts()
    if (user?.email) {
      fetchCategories()
    }
  }, [user?.email])

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || (product.category && product.category._id === selectedCategory)
    return matchesSearch && matchesCategory
  })

  const getStockStatus = (current: number, min: number, max: number) => {
    if (current <= min) return { class: 'badge-error', text: 'Stock faible' }
    if (current >= max) return { class: 'badge-success', text: 'Stock plein' }
    return { class: 'badge-warning', text: 'Stock normal' }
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

  return (
    <Wrapper>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-base-content mb-2">
              Grand Dépôt
            </h1>
            <p className="text-base-content/70">
              Gestion centralisée des produits et affectation aux boutiques
            </p>
          </div>
          <Link href="/warehouse/products/new" className="btn btn-primary">
            <Plus className="w-5 h-5" />
            Nouveau Produit
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-primary">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">Total Produits</div>
            <div className="stat-value text-primary">{products.length}</div>
          </div>
          
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-error">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">Stock Faible</div>
            <div className="stat-value text-error">
              {products.filter(p => p.currentStock <= p.minStock).length}
            </div>
          </div>
          
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-success">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">Stock Normal</div>
            <div className="stat-value text-success">
              {products.filter(p => p.currentStock > p.minStock && p.currentStock < p.maxStock).length}
            </div>
          </div>
          
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-info">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">Stock Plein</div>
            <div className="stat-value text-info">
              {products.filter(p => p.currentStock >= p.maxStock).length}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-base-200 rounded-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="form-control">
                <div className="input-group">
                  <input
                    type="text"
                    placeholder="Rechercher un produit..."
                    className="input input-bordered flex-1"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <button className="btn btn-square">
                    <Search className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="w-full md:w-64">
              <select
                className="select select-bordered w-full"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Toutes les catégories</option>
                {categories.map(category => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Products List */}
        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <div className="p-4 bg-base-200 rounded-full mb-4">
              <Package className="w-12 h-12 text-base-content/50" />
            </div>
            <h3 className="text-xl font-semibold text-base-content mb-2">Aucun produit trouvé</h3>
            <p className="text-base-content/70 text-center max-w-md mb-6">
              {products.length === 0 ? "Commencez par ajouter des produits au grand dépôt" : "Aucun produit ne correspond à vos critères de recherche"}
            </p>
            {products.length === 0 && (
              <Link href="/warehouse/products/new" className="btn btn-primary">
                <Plus className="w-5 h-5" />
                Ajouter le premier produit
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Stock Actuel</th>
                  <th>Stock Min/Max</th>
                  <th>Cartons</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(product => {
                  const stockStatus = getStockStatus(product.currentStock, product.minStock, product.maxStock)
                  
                  return (
                    <tr key={product._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="avatar">
                            <div className="w-12 h-12 rounded-lg">
                              <img 
                                src={product.imageUrl || '/placeholder-product.svg'} 
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>
                          <div>
                            <div className="font-bold">{product.name}</div>
                            <div className="text-sm opacity-50">{product.description}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-outline">{product.category?.name || 'Sans catégorie'}</span>
                      </td>
                      <td>
                        <div className="font-bold text-lg">
                          {product.currentStock} {product.unit}
                        </div>
                      </td>
                      <td>
                        <div className="text-sm">
                          <div>Min: {product.minStock} {product.unit}</div>
                          <div>Max: {product.maxStock} {product.unit}</div>
                        </div>
                      </td>
                      <td>
                        {product.numberOfCartons > 0 && product.piecesPerCarton > 0 ? (
                          <div className="text-sm">
                            <span className="font-semibold">{product.numberOfCartons}</span> × <span className="font-semibold">{product.piecesPerCarton}</span> pièces
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${stockStatus.class}`}>
                          {stockStatus.text}
                        </span>
                      </td>
                      <td>
                        <Link href={`/warehouse/products/${product._id}`} className="btn btn-primary btn-sm">
                          Gérer
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Wrapper>
  )
}

export default WarehousePage
