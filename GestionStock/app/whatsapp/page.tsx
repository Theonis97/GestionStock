'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { MessageSquare, Phone, Building2, Settings, TestTube } from 'lucide-react'
import { toast } from 'react-toastify'

interface Boutique {
  _id: string
  name: string
  boutiquePhone?: string
  address?: string
}

const WhatsAppConfigPage = () => {
  const { authenticatedFetch } = useAuth()
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [loading, setLoading] = useState(true)
  const [testMessage, setTestMessage] = useState('')
  const [testResult, setTestResult] = useState<unknown>(null)

  useEffect(() => {
    fetchBoutiques()
  }, [])

  const fetchBoutiques = async () => {
    try {
      setLoading(true)
      const response = await authenticatedFetch('/api/boutiques')
      
      if (response.ok) {
        const data = await response.json()
        setBoutiques(data)
      } else {
        toast.error('Erreur lors du chargement des boutiques')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des boutiques')
    } finally {
      setLoading(false)
    }
  }

  const testMessageParsing = async () => {
    if (!testMessage.trim()) {
      toast.error('Veuillez entrer un message de test')
      return
    }

    try {
      const response = await authenticatedFetch('/api/whatsapp/parse-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: testMessage
        })
      })

      if (response.ok) {
        const result = await response.json()
        setTestResult(result)
        toast.success('Message parsé avec succès')
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors du parsing')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du test')
    }
  }

  const getExamples = async () => {
    try {
      const response = await authenticatedFetch('/api/whatsapp/parse-message')
      
      if (response.ok) {
        const data = await response.json()
        setTestResult({ examples: data.examples, format: data.format, priceFormats: data.priceFormats })
      }
    } catch (error) {
      console.error('Erreur:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Settings className="w-8 h-8 text-blue-600" />
        <h1 className="text-3xl font-bold text-gray-900">Configuration WhatsApp</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Configuration des boutiques */}
        <div className="card bg-white shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Boutiques WhatsApp
            </h2>
            
            <div className="space-y-4">
              {boutiques.map((boutique) => (
                <div key={boutique._id} className="border rounded-lg p-4">
                  <h3 className="font-semibold">{boutique.name}</h3>
                  <p className="text-sm text-gray-600">{boutique.address}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">
                      {boutique.boutiquePhone ? (
                        <span className="text-green-600 font-medium">
                          {boutique.boutiquePhone}
                        </span>
                      ) : (
                        <span className="text-red-500">Non configuré</span>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Test de parsing */}
        <div className="card bg-white shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex items-center gap-2">
              <TestTube className="w-5 h-5" />
              Test de Parsing
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="label">
                  <span className="label-text">Message de test</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full h-32"
                  placeholder="Coca 2 10000f&#10;Pizza 1 15000&#10;Pain 3"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                />
              </div>
              
              <div className="flex gap-2">
                <button
                  className="btn btn-primary"
                  onClick={testMessageParsing}
                >
                  Tester le parsing
                </button>
                <button
                  className="btn btn-outline"
                  onClick={getExamples}
                >
                  Voir les exemples
                </button>
              </div>

              {testResult && (
                <div className="mt-4">
                  <h3 className="font-semibold mb-2">Résultat :</h3>
                  <pre className="bg-gray-100 p-4 rounded-lg text-sm overflow-auto">
                    {JSON.stringify(testResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Documentation */}
      <div className="card bg-white shadow-lg mt-8">
        <div className="card-body">
          <h2 className="card-title flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Documentation WhatsApp
          </h2>
          
          <div className="prose max-w-none">
            <h3>Format des messages</h3>
            <p>Les messages WhatsApp doivent suivre ce format :</p>
            <pre className="bg-gray-100 p-4 rounded-lg">
{`NomProduit Quantité [Prix]
Coca 2 10000f
Pizza 1 15000
Pain 3`}
            </pre>

            <h3>Formats de prix supportés</h3>
            <ul>
              <li><code>10000f</code> - Prix avec suffixe "f"</li>
              <li><code>10k</code> - Prix en milliers</li>
              <li><code>1.5m</code> - Prix en millions</li>
              <li><code>10000 FCFA</code> - Prix avec devise</li>
              <li><code>10000 CFA</code> - Prix avec devise courte</li>
            </ul>

            <h3>Endpoints disponibles</h3>
            <ul>
              <li><code>GET /api/products/search?query=</code> - Rechercher des produits</li>
              <li><code>GET /api/clients/search?phone=</code> - Rechercher un client</li>
              <li><code>GET /api/boutiques/whatsapp?phone=</code> - Trouver une boutique</li>
              <li><code>POST /api/orders/whatsapp</code> - Créer une commande</li>
              <li><code>POST /api/whatsapp/parse-message</code> - Parser un message</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WhatsAppConfigPage
