"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../components/Wrapper'
import { useAuth } from '../contexts/AuthContext';
import { Package, Search, Plus, Edit, Eye } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import ProductImage from '../components/ProductImage'

interface Product {
  _id: string
  name: string
  description: string
  currentStock: number
  minStock: number
  maxStock: number
  unit: string
  imageUrl: string
  category: {
    _id: string
    name: string
  } | null
  createdAt: string
}

const ProductsPage = () => {
  const { user } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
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
    if (current <= min) return { status: 'Rupture', color: 'text-red-600 bg-red-100' }
    if (current <= min + (max - min) * 0.3) return { status: 'Faible', color: 'text-orange-600 bg-orange-100' }
    if (current >= max * 0.8) return { status: 'Élevé', color: 'text-green-600 bg-green-100' }
    return { status: 'Normal', color: 'text-blue-600 bg-blue-100' }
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
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Produits</h1>
                <p className="text-gray-600 mt-2">Gestion de tous les produits du système</p>
              </div>
              <Link
                href="/warehouse/products/new"
                className="btn btn-primary"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nouveau Produit
              </Link>
            </div>
          </div>

          {/* Filters */}
          <div className="card bg-base-100 shadow mb-6">
            <div className="card-body">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Rechercher un produit..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="input input-bordered w-full pl-10"
                    />
                  </div>
                </div>
                <div className="md:w-64">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="select select-bordered w-full"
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
          </div>

          {/* Products Table */}
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <h2 className="card-title">Liste des Produits ({filteredProducts.length})</h2>
              
              {filteredProducts.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
                  <p className="text-base-content/70">Aucun produit trouvé</p>
                  <p className="text-sm text-base-content/50">
                    {searchTerm || selectedCategory 
                      ? 'Essayez de modifier vos critères de recherche' 
                      : 'Commencez par créer votre premier produit'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table table-zebra">
                    <thead>
                      <tr>
                        <th>Produit</th>
                        <th>Catégorie</th>
                        <th>Stock Actuel</th>
                        <th>Stock Min/Max</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product) => {
                        const stockStatus = getStockStatus(product.currentStock, product.minStock, product.maxStock)
                        return (
                          <tr key={product._id}>
                            <td>
                              <div className="flex items-center space-x-3">
                                <ProductImage
                                  src={product.imageUrl}
                                  alt={product.name}
                                  heightClass="h-12"
                                  widthClass="w-12"
                                />
                                <div>
                                  <div className="font-bold">{product.name}</div>
                                  <div className="text-sm opacity-50">{product.description}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="badge badge-outline">
                                {product.category?.name || 'Sans catégorie'}
                              </div>
                            </td>
                            <td>
                              <div className="font-medium">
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
                              <div className={`badge ${stockStatus.color}`}>
                                {stockStatus.status}
                              </div>
                            </td>
                            <td>
                              <div className="flex space-x-2">
                                <Link
                                  href={`/warehouse/products/${product._id}`}
                                  className="btn btn-ghost btn-sm"
                                >
                                  <Eye className="w-4 h-4" />
                                </Link>
                                <Link
                                  href={`/warehouse/products/${product._id}/edit`}
                                  className="btn btn-ghost btn-sm"
                                >
                                  <Edit className="w-4 h-4" />
                                </Link>
                                <Link
                                  href={`/warehouse/products/${product._id}/assign`}
                                  className="btn btn-primary btn-sm"
                                >
                                  Assigner
                                </Link>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Wrapper>
  )
}

export default ProductsPage
