"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { Users, ArrowLeft, Mail, Lock, User, Phone, MapPin, Camera, Map } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import { useRouter, useSearchParams } from 'next/navigation';
interface Boutique {
  _id: string
  name: string
}

interface DeliveryZone {
  _id: string
  name: string
  description?: string
  color?: string
}

interface UserFormData {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  role: string
  address: string
  phone: string
  boutiqueId: string
  // Champs spécifiques aux livreurs
  licenseNumber: string
  vehicleType: string
  vehiclePlate: string
  deliveryZoneId: string // Zone de livraison pour les livreurs Intech
}

const NewUserPage = () => {
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([])
  const [isIntechBoutique, setIsIntechBoutique] = useState(false)
  const [loadingZones, setLoadingZones] = useState(false)
  
  // Déterminer le rôle par défaut basé sur l'URL ou l'utilisateur connecté
  const getDefaultRole = () => {
    const roleParam = searchParams.get('role')
    if (roleParam && (roleParam === 'LIVREUR' || roleParam === 'GESTIONNAIRE_BOUTIQUE')) {
      return roleParam
    }
    return user?.role === 'GESTIONNAIRE_STOCK' ? 'GESTIONNAIRE_BOUTIQUE' : user?.role === 'ADMIN' ? 'GESTIONNAIRE_STOCK' : 'GESTIONNAIRE_STOCK'
  }
  
  const [formData, setFormData] = useState<UserFormData>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: getDefaultRole(),
    address: '',
    phone: '',
    boutiqueId: '',
    // Champs spécifiques aux livreurs
    licenseNumber: '',
    vehicleType: '',
    vehiclePlate: '',
    deliveryZoneId: '' // Zone de livraison pour les livreurs Intech
  })

  const fetchBoutiques = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      console.log('🔑 Token pour boutiques:', token ? 'Présent' : 'Absent')
      
      const response = await fetch('/api/boutiques', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      })
      
      console.log('📡 Statut réponse boutiques:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('✅ Boutiques récupérées:', data.length)
        setBoutiques(data)
      } else {
        const errorText = await response.text()
        console.error('❌ Erreur lors du chargement des boutiques:', response.status, errorText)
        toast.error('Erreur lors du chargement des boutiques')
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des boutiques:', error)
      toast.error('Erreur lors du chargement des boutiques')
    }
  }

  useEffect(() => {
    fetchBoutiques()
  }, [])

  // Mettre à jour le rôle quand les paramètres de l'URL changent
  useEffect(() => {
    const roleParam = searchParams.get('role')
    if (roleParam && (roleParam === 'LIVREUR' || roleParam === 'GESTIONNAIRE_BOUTIQUE')) {
      setFormData(prev => ({ ...prev, role: roleParam }))
    }
  }, [searchParams])

  // Charger les zones de livraison pour une boutique
  const fetchDeliveryZones = async (boutiqueId: string, role: string) => {
    if (!boutiqueId) {
      setDeliveryZones([])
      setIsIntechBoutique(false)
      setFormData(prev => ({ ...prev, deliveryZoneId: '' }))
      return
    }

    // Vérifier si c'est la boutique Intech
    const selectedBoutique = boutiques.find(b => b._id === boutiqueId)
    const isIntech = selectedBoutique?.name.toLowerCase().includes('intech')
    setIsIntechBoutique(isIntech || false)

    // Charger les zones seulement si c'est Intech et que c'est un livreur
    if (isIntech && role === 'LIVREUR') {
      setLoadingZones(true)
      try {
        const token = localStorage.getItem('auth_token')
        const response = await fetch(`/api/delivery-zones?boutiqueId=${boutiqueId}`, {
          headers: {
            ...(token && { 'Authorization': `Bearer ${token}` }),
          },
        })
        
        if (response.ok) {
          const data = await response.json()
          setDeliveryZones(data.zones || [])
        } else {
          console.error('Erreur lors du chargement des zones:', response.status)
          setDeliveryZones([])
        }
      } catch (error) {
        console.error('Erreur lors du chargement des zones:', error)
        setDeliveryZones([])
      } finally {
        setLoadingZones(false)
      }
    } else {
      setDeliveryZones([])
      setFormData(prev => ({ ...prev, deliveryZoneId: '' }))
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    const newFormData = { ...formData, [name]: value }
    setFormData(newFormData)

    // Si la boutique change, charger les zones
    if (name === 'boutiqueId') {
      fetchDeliveryZones(value, formData.role)
    }

    // Si le rôle change, recharger les zones si une boutique est sélectionnée
    if (name === 'role') {
      if (formData.boutiqueId) {
        fetchDeliveryZones(formData.boutiqueId, value)
      } else {
        setDeliveryZones([])
        setIsIntechBoutique(false)
        setFormData(prev => ({ ...prev, deliveryZoneId: '' }))
      }
    }
  }

  // Recharger les zones quand le rôle ou la boutique change
  useEffect(() => {
    if (formData.boutiqueId && formData.role === 'LIVREUR' && boutiques.length > 0) {
      fetchDeliveryZones(formData.boutiqueId, formData.role)
    } else if (!formData.boutiqueId || formData.role !== 'LIVREUR') {
      setDeliveryZones([])
      setIsIntechBoutique(false)
      setFormData(prev => ({ ...prev, deliveryZoneId: '' }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.role, formData.boutiqueId, boutiques.length])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    // Validation
    if (formData.password !== formData.confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas')
      setLoading(false)
      return
    }

    if (formData.password.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères')
      setLoading(false)
      return
    }

    // Validation spécifique pour les livreurs Intech - la zone est requise
    if (formData.role === 'LIVREUR' && isIntechBoutique && (!formData.deliveryZoneId || formData.deliveryZoneId.trim() === '')) {
      toast.error('Veuillez sélectionner une zone de livraison pour les livreurs de la boutique Intech')
      setLoading(false)
      return
    }

    try {
      // Préparer les données à envoyer
      const requestData: any = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        address: formData.address,
        phone: formData.phone,
        // Les admins et gestionnaires de stock peuvent ne pas avoir de boutique assignée
        boutiqueId: (formData.role === 'ADMIN' || formData.role === 'GESTIONNAIRE_STOCK') ? null : (formData.boutiqueId || null)
      }

      // Ajouter les champs spécifiques aux livreurs
      if (formData.role === 'LIVREUR') {
        requestData.licenseNumber = formData.licenseNumber
        requestData.vehicleType = formData.vehicleType
        requestData.vehiclePlate = formData.vehiclePlate

        // Ajouter la zone de livraison si sélectionnée (pour Intech)
        if (formData.deliveryZoneId && formData.deliveryZoneId.trim() !== '') {
          requestData.deliveryZoneIds = [formData.deliveryZoneId]
        }
      }

      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      })

      if (response.ok) {
        toast.success('Utilisateur créé avec succès')
        router.push('/')
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la création de l\'utilisateur')
      }
    } catch (error) {
      console.error('Erreur lors de la création:', error)
      toast.error('Erreur lors de la création de l\'utilisateur')
    } finally {
      setLoading(false)
    }
  }

  const getRoleDescription = (role: string) => {
    switch (role) {
      case 'GESTIONNAIRE_STOCK':
        return 'Gère les produits et le stock - Peut superviser toutes les boutiques'
      case 'LIVREUR':
        return 'Gère les livraisons - Appartient à une boutique spécifique'
      case 'ADMIN':
        return 'Accès complet au système - Supervise toutes les boutiques'
      case 'GESTIONNAIRE_BOUTIQUE':
        return 'Gère une boutique spécifique'
      case 'CAISSIERE_CENTRALE':
        return 'Gère toutes les caisses et transactions - Vue centralisée sur toutes les boutiques'
      case 'CAISSIERE_BOUTIQUE':
        return 'Gère les ventes et transactions - Appartient à une boutique spécifique'
      default:
        return ''
    }
  }

  return (
    <Wrapper>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Link 
              href="/users" 
              className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-4"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Retour aux utilisateurs
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">
              {formData.role === 'LIVREUR' ? 'Créer un nouveau livreur' : 
               formData.role === 'GESTIONNAIRE_BOUTIQUE' ? 'Créer un nouveau gestionnaire de boutique' : 
               formData.role === 'CAISSIERE_CENTRALE' ? 'Créer une caissière centrale' :
               formData.role === 'CAISSIERE_BOUTIQUE' ? 'Créer une caissière de boutique' :
               'Ajouter un nouvel utilisateur'}
            </h1>
            <p className="text-gray-600 mt-2">
              {formData.role === 'LIVREUR' ? 'Ajoutez un nouveau livreur à votre équipe de livraison' : 
               formData.role === 'GESTIONNAIRE_BOUTIQUE' ? 'Créez un nouveau gestionnaire pour une boutique' : 
               formData.role === 'CAISSIERE_CENTRALE' ? 'Créez une caissière avec vue centralisée sur toutes les boutiques' :
               formData.role === 'CAISSIERE_BOUTIQUE' ? 'Créez une caissière pour une boutique spécifique' :
               'Créez un nouveau compte utilisateur pour votre système'}
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Nom et Prénom */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <User className="w-4 h-4 inline mr-2" />
                    Prénom *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Prénom"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <User className="w-4 h-4 inline mr-2" />
                    Nom *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Nom"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Mail className="w-4 h-4 inline mr-2" />
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="email@exemple.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Mot de passe */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Lock className="w-4 h-4 inline mr-2" />
                    Mot de passe *
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Lock className="w-4 h-4 inline mr-2" />
                    Confirmer le mot de passe *
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              {/* Rôle */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Users className="w-4 h-4 inline mr-2" />
                  Rôle *
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  {user?.role === 'ADMIN' ? (
                    // ADMIN peut créer tous les rôles
                    <>
                      <option value="ADMIN">Administrateur</option>
                      <option value="GESTIONNAIRE_STOCK">Gestionnaire de Stock</option>
                      <option value="GESTIONNAIRE_BOUTIQUE">Gestionnaire de Boutique</option>
                      <option value="LIVREUR">Livreur</option>
                      <option value="CAISSIERE_CENTRALE">Caissière Centrale</option>
                      <option value="CAISSIERE_BOUTIQUE">Caissière Boutique</option>
                    </>
                  ) : user?.role === 'GESTIONNAIRE_STOCK' ? (
                    // GESTIONNAIRE_STOCK peut créer seulement LIVREUR et GESTIONNAIRE_BOUTIQUE
                    <>
                      <option value="GESTIONNAIRE_BOUTIQUE">Gestionnaire de Boutique</option>
                      <option value="LIVREUR">Livreur</option>
                    </>
                  ) : (
                    // Autres rôles (par défaut)
                    <>
                      <option value="GESTIONNAIRE_STOCK">Gestionnaire de Stock</option>
                      <option value="GESTIONNAIRE_BOUTIQUE">Gestionnaire de Boutique</option>
                      <option value="LIVREUR">Livreur</option>
                      <option value="CAISSIERE_CENTRALE">Caissière Centrale</option>
                      <option value="CAISSIERE_BOUTIQUE">Caissière Boutique</option>
                    </>
                  )}
                </select>
                <p className="text-sm text-gray-500 mt-1">
                  {getRoleDescription(formData.role)}
                </p>
              </div>

              {/* Adresse */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-2" />
                  Adresse
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Adresse complète"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Téléphone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Phone className="w-4 h-4 inline mr-2" />
                  Numéro de téléphone
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+241 XX XX XX XX"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Boutique */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Users className="w-4 h-4 inline mr-2" />
                  Boutique
                </label>
                <select
                  name="boutiqueId"
                  value={formData.boutiqueId}
                  onChange={handleChange}
                  disabled={formData.role === 'ADMIN' || formData.role === 'GESTIONNAIRE_STOCK'}
                  className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    (formData.role === 'ADMIN' || formData.role === 'GESTIONNAIRE_STOCK') ? 'bg-gray-100 cursor-not-allowed' : ''
                  }`}
                  required={formData.role === 'LIVREUR' || formData.role === 'CAISSIERE_BOUTIQUE' || formData.role === 'GESTIONNAIRE_BOUTIQUE'}
                >
                  <option value="">
                    {formData.role === 'ADMIN' 
                      ? 'Admin - Aucune boutique assignée' 
                      : formData.role === 'GESTIONNAIRE_STOCK'
                      ? 'Gestionnaire Global - Supervise toutes les boutiques'
                      : 'Sélectionner une boutique'
                    }
                  </option>
                  {boutiques.map((boutique) => (
                    <option key={boutique._id} value={boutique._id}>
                      {boutique.name}
                    </option>
                  ))}
                </select>
                {formData.role === 'ADMIN' && (
                  <p className="text-sm text-blue-600 mt-1">
                    Les administrateurs supervisent toutes les boutiques
                  </p>
                )}
                {formData.role === 'GESTIONNAIRE_STOCK' && (
                  <p className="text-sm text-blue-600 mt-1">
                    Les gestionnaires de stock peuvent superviser toutes les boutiques ou être assignés à une boutique spécifique
                  </p>
                )}
                {(formData.role === 'LIVREUR' || formData.role === 'CAISSIERE_BOUTIQUE' || formData.role === 'GESTIONNAIRE_BOUTIQUE') && (
                  <p className="text-sm text-red-600 mt-1">
                    Une boutique doit être sélectionnée pour ce rôle
                  </p>
                )}
                {formData.role === 'CAISSIERE_CENTRALE' && (
                  <p className="text-sm text-blue-600 mt-1">
                    La caissière centrale supervise toutes les boutiques
                  </p>
                )}
              </div>

              {/* Champs spécifiques aux livreurs */}
              {formData.role === 'LIVREUR' && (
                <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h3 className="text-lg font-semibold text-blue-800 mb-4">
                    Informations du livreur
                  </h3>
                  
                  {/* Numéro de permis */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Numéro de permis de conduire *
                    </label>
                    <input
                      type="text"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ex: AB123456"
                      required
                    />
                  </div>

                  {/* Type de véhicule */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Type de véhicule *
                    </label>
                    <select
                      name="vehicleType"
                      value={formData.vehicleType}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="">Sélectionner un type de véhicule</option>
                      <option value="MOTO">Moto</option>
                      <option value="VOITURE">Voiture</option>
                      <option value="CAMION">Camion</option>
                      <option value="VAN">Van</option>
                    </select>
                  </div>

                  {/* Plaque d'immatriculation */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plaque d'immatriculation *
                    </label>
                    <input
                      type="text"
                      name="vehiclePlate"
                      value={formData.vehiclePlate}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ex: 1234-AB-01"
                      required
                    />
                  </div>

                  {/* Zone de livraison - Uniquement pour la boutique Intech */}
                  {isIntechBoutique && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Map className="w-4 h-4 inline mr-2" />
                        Zone de livraison *
                      </label>
                      {loadingZones ? (
                        <div className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50">
                          <span className="text-gray-500">Chargement des zones...</span>
                        </div>
                      ) : deliveryZones.length > 0 ? (
                        <select
                          name="deliveryZoneId"
                          value={formData.deliveryZoneId}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        >
                          <option value="">Sélectionner une zone de livraison</option>
                          {deliveryZones.map((zone) => (
                            <option key={zone._id} value={zone._id}>
                              {zone.name} {zone.description ? `- ${zone.description}` : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="w-full px-4 py-3 border border-yellow-300 rounded-lg bg-yellow-50">
                          <span className="text-yellow-700 text-sm">
                            Aucune zone de livraison disponible pour cette boutique. Veuillez créer une zone d'abord.
                          </span>
                        </div>
                      )}
                      <p className="text-sm text-blue-600 mt-1">
                        La zone de livraison sera automatiquement attribuée à ce livreur
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Photo de profil */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Camera className="w-4 h-4 inline mr-2" />
                  Photo de profil
                </label>
                <div className="flex items-center space-x-4">
                  <button
                    type="button"
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Choisir un fichier
                  </button>
                  <span className="text-sm text-gray-500">Aucun fichier choisi</span>
                </div>
              </div>

              {/* Boutons d'action */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => router.push('/users')}
                  className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Création...' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Wrapper>
  )
}

export default NewUserPage