"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../../components/Wrapper'
import { ArrowLeft, Save, Upload } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../contexts/AuthContext';
interface Category {
  _id: string
  name: string
}

interface ProductFormData {
  name: string
  description: string
  categoryId: string
  price: number
  currentStock: number
  minStock: number
  maxStock: number
  unit: string
  imageUrl: string
  numberOfCartons: number
  piecesPerCarton: number
}

const NewWarehouseProductPage = () => {
  const router = useRouter()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    description: '',
    categoryId: '',
    price: 0,
    currentStock: 0,
    minStock: 10,
    maxStock: 10000000,
    unit: 'pièce',
    imageUrl: '',
    numberOfCartons: 0,
    piecesPerCarton: 0
  })

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/categories', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })
      if (response.ok) {
        const data = await response.json()
        setCategories(data)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des catégories:', error)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => {
      const newData = {
        ...prev,
        [name]: name.includes('Stock') || name.includes('Carton') || name.includes('Pieces') || name === 'price' ? 
          (name === 'price' ? parseFloat(value) || 0 : parseInt(value) || 0) : value
      }
      
      // Calcul automatique du stock total si on modifie les cartons ou pièces par carton
      if (name === 'numberOfCartons' || name === 'piecesPerCarton') {
        const cartons = name === 'numberOfCartons' ? parseInt(value) || 0 : prev.numberOfCartons
        const piecesPerCarton = name === 'piecesPerCarton' ? parseInt(value) || 0 : prev.piecesPerCarton
        newData.currentStock = cartons * piecesPerCarton
      }
      
      return newData
    })
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        const data = await response.json()
        console.log('📸 Données de l\'upload:', data)
        setFormData(prev => ({ ...prev, imageUrl: data.path }))
        toast.success('Image uploadée avec succès')
      } else {
        toast.error('Erreur lors de l\'upload de l\'image')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'upload de l\'image')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/warehouse/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success('Produit ajouté au grand dépôt avec succès')
        router.push('/warehouse')
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de l\'ajout du produit')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'ajout du produit')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Wrapper>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/warehouse" className="btn btn-ghost btn-circle">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-base-content">
              Nouveau Produit - Grand Dépôt
            </h1>
            <p className="text-base-content/70">
              Ajouter un nouveau produit au grand dépôt central
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title mb-4">Informations de base</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Nom du produit *</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      className="input input-bordered"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Prix unitaire (FCFA) *</span>
                    </label>
                    <input
                      type="number"
                      name="price"
                      className="input input-bordered"
                      value={formData.price}
                      onChange={handleInputChange}
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Catégorie *</span>
                    </label>
                    <select
                      name="categoryId"
                      className="select select-bordered"
                      value={formData.categoryId}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">Sélectionner une catégorie</option>
                      {categories.map(category => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Unité de mesure *</span>
                    </label>
                    <select
                      name="unit"
                      className="select select-bordered"
                      value={formData.unit}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="pièce">Pièce</option>
                      <option value="kg">Kilogramme</option>
                      <option value="g">Gramme</option>
                      <option value="litre">Litre</option>
                      <option value="ml">Millilitre</option>
                      <option value="m">Mètre</option>
                      <option value="cm">Centimètre</option>
                      <option value="paquet">Paquet</option>
                      <option value="boîte">Boîte</option>
                      <option value="carton">Carton</option>
                    </select>
                  </div>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Description</span>
                  </label>
                  <textarea
                    name="description"
                    className="textarea textarea-bordered h-24"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Description du produit..."
                  />
                </div>
              </div>
            </div>

            {/* Stock Info */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title mb-4">Gestion du stock</h2>
                
                {/* Section Cartons et Pièces */}
                <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                  <h3 className="text-lg font-semibold mb-4 text-blue-800">📦 Calcul automatique du stock</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-control">
                      <label className="label">
                        <span className="label-text">Nombre de cartons *</span>
                      </label>
                      <input
                        type="number"
                        name="numberOfCartons"
                        className="input input-bordered"
                        value={formData.numberOfCartons}
                        onChange={handleInputChange}
                        min="0"
                        placeholder="Ex: 10"
                        required
                      />
                    </div>

                    <div className="form-control">
                      <label className="label">
                        <span className="label-text">Pièces par carton *</span>
                      </label>
                      <input
                        type="number"
                        name="piecesPerCarton"
                        className="input input-bordered"
                        value={formData.piecesPerCarton}
                        onChange={handleInputChange}
                        min="0"
                        placeholder="Ex: 24"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="mt-4 p-3 bg-green-100 rounded-lg">
                    <div className="flex items-center gap-2">
                      <span className="text-green-800 font-semibold">✅ Stock total calculé automatiquement :</span>
                      <span className="text-2xl font-bold text-green-900">
                        {formData.numberOfCartons * formData.piecesPerCarton} pièces
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Stock actuel (calculé automatiquement)</span>
                    </label>
                    <input
                      type="number"
                      name="currentStock"
                      className="input input-bordered bg-gray-100"
                      value={formData.currentStock}
                      onChange={handleInputChange}
                      min="0"
                      readOnly
                    />
                    <label className="label">
                      <span className="label-text-alt text-gray-500">Calculé automatiquement à partir des cartons</span>
                    </label>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Stock minimum *</span>
                    </label>
                    <input
                      type="number"
                      name="minStock"
                      className="input input-bordered"
                      value={formData.minStock}
                      onChange={handleInputChange}
                      min="0"
                      required
                    />
                  </div>

                  {/* Stock maximum masqué - valeur par défaut 10,000,000 */}
                  <input
                    type="hidden"
                    name="maxStock"
                    value={formData.maxStock}
                  />
                </div>

              </div>
            </div>

            {/* Image Upload */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title mb-4">Image du produit</h2>
                
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Image du produit</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="file-input file-input-bordered w-full"
                    onChange={handleImageUpload}
                  />
                  <label className="label">
                    <span className="label-text-alt">Formats acceptés: JPG, PNG, GIF (max 5MB)</span>
                  </label>
                </div>

                {formData.imageUrl && (
                  <div className="mt-4">
                    <img
                      src={formData.imageUrl}
                      alt="Aperçu"
                      className="w-32 h-32 object-cover rounded-lg"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-4">
              <Link href="/warehouse" className="btn btn-ghost">
                Annuler
              </Link>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Ajouter au Grand Dépôt
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Wrapper>
  )
}

export default NewWarehouseProductPage
