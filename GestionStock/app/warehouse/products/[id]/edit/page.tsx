"use client"
import React, { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation';
import Link from 'next/link'
import { ArrowLeft, Save, Upload } from 'lucide-react';
import Wrapper from '../../../../components/Wrapper'
import { useAuth } from '../../../../contexts/AuthContext';
import { toast } from 'react-toastify';
interface WarehouseProduct {
  id: string
  name: string
  description: string
  unit: string
  imageUrl: string
  currentStock: number
  minStock: number
  maxStock: number
  numberOfCartons: number
  piecesPerCarton: number
  category: {
    id: string
    name: string
  }
}

interface Category {
  id: string
  name: string
}

interface EditProductFormData {
  name: string
  description: string
  categoryId: string
  unit: string
  minStock: number
  maxStock: number
  numberOfCartons: number
  piecesPerCarton: number
}

interface EditProductPageProps {
  params: Promise<{ id: string }>
}

const EditProductPage = ({ params }: EditProductPageProps) => {
  const router = useRouter()
  const { user } = useAuth()
  const resolvedParams = use(params)
  const [product, setProduct] = useState<WarehouseProduct | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  
  const [formData, setFormData] = useState<EditProductFormData>({
    name: '',
    description: '',
    categoryId: '',
    unit: '',
    minStock: 0,
    maxStock: 10000000,
    numberOfCartons: 0,
    piecesPerCarton: 0
  })

  // Calcul automatique du stock actuel
  const calculatedStock = formData.numberOfCartons * formData.piecesPerCarton

  const fetchProduct = async () => {
    // Vérifier que l'ID existe avant de faire l'appel API
    if (!resolvedParams?.id) {
      console.error('ID du produit non défini')
      return
    }

    try {
      const response = await fetch(`/api/warehouse/products/${resolvedParams.id}`)
      if (response.ok) {
        const productData = await response.json()
        setProduct(productData)
        setFormData({
          name: productData.name,
          description: productData.description,
          categoryId: productData.category._id,
          unit: productData.unit,
          minStock: productData.minStock,
          maxStock: productData.maxStock,
          numberOfCartons: productData.numberOfCartons,
          piecesPerCarton: productData.piecesPerCarton
        })
        if (productData.imageUrl) {
          setPreviewUrl(productData.imageUrl)
        }
      } else {
        toast.error('Produit non trouvé')
        router.push('/warehouse')
      }
    } catch (error) {
      console.error('Erreur lors du chargement du produit:', error)
      toast.error('Erreur lors du chargement du produit')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      if (user?.email) {
        const response = await fetch(`/api/categories?email=${user.email}`)
        if (response.ok) {
          const categoriesData = await response.json()
          setCategories(categoriesData)
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement des catégories:', error)
    }
  }

  useEffect(() => {
    if (user?.email) {
      fetchProduct()
      fetchCategories()
    }
  }, [user, resolvedParams.id])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'minStock' || name === 'maxStock' || name === 'numberOfCartons' || name === 'piecesPerCarton' 
        ? Number(value) 
        : value
    }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null
    setFile(selectedFile)
    if (selectedFile) {
      setPreviewUrl(URL.createObjectURL(selectedFile))
    }
  }

  const handleImageUpload = async (): Promise<string> => {
    if (!file) return product?.imageUrl || ''

    const imageData = new FormData()
    imageData.append('file', file)
    
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: imageData
    })
    
    if (!response.ok) {
      throw new Error('Erreur lors de l\'upload de l\'image')
    }
    
    const data = await response.json()
    return data.path
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      let imageUrl = product?.imageUrl || ''

      // Upload de la nouvelle image si nécessaire
      if (file) {
        imageUrl = await handleImageUpload()
      }

      const updateData = {
        ...formData,
        currentStock: calculatedStock,
        imageUrl
      }

      const response = await fetch(`/api/warehouse/products/${resolvedParams.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      })

      if (response.ok) {
        toast.success('Produit mis à jour avec succès !')
        router.push(`/warehouse/products/${resolvedParams.id}`)
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la mise à jour')
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour:', error)
      toast.error('Erreur lors de la mise à jour du produit')
    } finally {
      setSaving(false)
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

  return (
    <Wrapper>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href={`/warehouse/products/${product.id}`} className="btn btn-ghost btn-circle">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-base-content">
              Modifier le Produit
            </h1>
            <p className="text-base-content/70">
              Modifier les informations du produit "{product.name}"
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Informations de base */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title">Informations de base</h2>
                
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Nom du produit *</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="input input-bordered"
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Description</span>
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    className="textarea textarea-bordered"
                    rows={3}
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Catégorie *</span>
                  </label>
                  <select
                    name="categoryId"
                    value={formData.categoryId}
                    onChange={handleInputChange}
                    className="select select-bordered"
                    required
                  >
                    <option value="">Sélectionner une catégorie</option>
                    {categories.map((category) => (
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
                  <input
                    type="text"
                    name="unit"
                    value={formData.unit}
                    onChange={handleInputChange}
                    className="input input-bordered"
                    placeholder="ex: pièce, kg, litre, etc."
                    required
                  />
                </div>
              </div>
            </div>

            {/* Image */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title">Image du produit</h2>
                
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Image actuelle</span>
                  </label>
                  {previewUrl && (
                    <div className="avatar">
                      <div className="w-32 h-32 rounded-lg">
                        <img 
                          src={previewUrl} 
                          alt="Aperçu" 
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Nouvelle image</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="file-input file-input-bordered"
                  />
                </div>
              </div>
            </div>

            {/* Gestion du stock */}
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title">Gestion du stock</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Stock minimum</span>
                    </label>
                    <input
                      type="number"
                      name="minStock"
                      value={formData.minStock}
                      onChange={handleInputChange}
                      className="input input-bordered"
                      min="0"
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Stock maximum</span>
                    </label>
                    <input
                      type="number"
                      name="maxStock"
                      value={formData.maxStock}
                      onChange={handleInputChange}
                      className="input input-bordered"
                      min="0"
                    />
                  </div>
                </div>

                <div className="divider">Stock par cartons</div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Nombre de cartons</span>
                    </label>
                    <input
                      type="number"
                      name="numberOfCartons"
                      value={formData.numberOfCartons}
                      onChange={handleInputChange}
                      className="input input-bordered"
                      min="0"
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Pièces par carton</span>
                    </label>
                    <input
                      type="number"
                      name="piecesPerCarton"
                      value={formData.piecesPerCarton}
                      onChange={handleInputChange}
                      className="input input-bordered"
                      min="0"
                    />
                  </div>
                </div>

                {calculatedStock > 0 && (
                  <div className="alert alert-info">
                    <span>📦 Stock total calculé automatiquement : <strong>{calculatedStock} {formData.unit}</strong></span>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <Link href={`/warehouse/products/${product.id}`} className="btn btn-ghost flex-1">
                Annuler
              </Link>
              <button 
                type="submit" 
                className="btn btn-primary flex-1"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Sauvegarde...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Sauvegarder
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

export default EditProductPage
