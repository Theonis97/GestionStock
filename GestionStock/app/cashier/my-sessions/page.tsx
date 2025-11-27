"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext'
import { Clock, DollarSign, Calendar, Eye, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'
import { toast } from 'react-toastify'

interface Session {
  _id: string
  openedAt: Date
  closedAt?: Date
  openingBalance: number
  closingBalance?: number
  expectedBalance?: number
  difference?: number
  totalSales: number
  totalTransactions: number
  status: 'OPEN' | 'CLOSED'
  notes?: string
}

export default function MySessionsPage() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [currentSession, setCurrentSession] = useState<Session | null>(null)
  const [showOpenModal, setShowOpenModal] = useState(false)
  const [showCloseModal, setShowCloseModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const [openingBalance, setOpeningBalance] = useState('')
  const [closingBalance, setClosingBalance] = useState('')
  const [closingNotes, setClosingNotes] = useState('')

  useEffect(() => {
    if (user?.email) {
      fetchSessions()
    }
  }, [user?.email])

  const fetchSessions = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/cashier/sessions', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        const data = await response.json()
        setSessions(data.sessions || [])
        setCurrentSession(data.currentSession || null)
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors du chargement des sessions')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des sessions')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenSession = async () => {
    if (!openingBalance || parseFloat(openingBalance) < 0) {
      toast.error('Veuillez saisir un solde d\'ouverture valide')
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/cashier/sessions/open', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          openingBalance: parseFloat(openingBalance)
        })
      })

      if (response.ok) {
        toast.success('✅ Session ouverte avec succès')
        setShowOpenModal(false)
        setOpeningBalance('')
        fetchSessions()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de l\'ouverture de la session')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'ouverture de la session')
    }
  }

  const handleCloseSession = async () => {
    if (!closingBalance || parseFloat(closingBalance) < 0) {
      toast.error('Veuillez saisir un solde de fermeture valide')
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/cashier/sessions/close', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          closingBalance: parseFloat(closingBalance),
          notes: closingNotes
        })
      })

      if (response.ok) {
        toast.success('✅ Session clôturée avec succès')
        setShowCloseModal(false)
        setClosingBalance('')
        setClosingNotes('')
        fetchSessions()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la clôture de la session')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la clôture de la session')
    }
  }

  const handleViewDetails = (session: Session) => {
    setSelectedSession(session)
    setShowDetailModal(true)
  }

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
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Clock className="w-8 h-8 text-primary" />
              Mes Sessions de Caisse
            </h1>
            <p className="text-base-content/70">Gestion de mes sessions de caisse</p>
          </div>
          {!currentSession && (
            <button 
              className="btn btn-primary"
              onClick={() => setShowOpenModal(true)}
            >
              <Clock className="w-4 h-4" />
              Ouvrir une Session
            </button>
          )}
        </div>

        {/* Session Actuelle */}
        {currentSession && (
          <div className="card bg-gradient-to-r from-primary to-secondary text-primary-content shadow-xl">
            <div className="card-body">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="card-title text-2xl mb-2">Session en Cours</h2>
                  <p className="opacity-90">
                    Ouverte le {new Date(currentSession.openedAt).toLocaleString('fr-FR')}
                  </p>
                </div>
                <button 
                  className="btn btn-warning"
                  onClick={() => setShowCloseModal(true)}
                >
                  <XCircle className="w-4 h-4" />
                  Clôturer
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="stat bg-white/10 rounded-lg">
                  <div className="stat-title text-primary-content/70">Solde d'ouverture</div>
                  <div className="stat-value text-2xl">{currentSession.openingBalance.toLocaleString()} FCFA</div>
                </div>

                <div className="stat bg-white/10 rounded-lg">
                  <div className="stat-title text-primary-content/70">Ventes totales</div>
                  <div className="stat-value text-2xl">{currentSession.totalSales.toLocaleString()} FCFA</div>
                </div>

                <div className="stat bg-white/10 rounded-lg">
                  <div className="stat-title text-primary-content/70">Transactions</div>
                  <div className="stat-value text-2xl">{currentSession.totalTransactions}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Historique */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title mb-4">Historique des Sessions</h2>
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Aucune session trouvée
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Date d'ouverture</th>
                      <th>Date de clôture</th>
                      <th>Solde ouverture</th>
                      <th>Solde clôture</th>
                      <th>Ventes</th>
                      <th>Écart</th>
                      <th>Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map((session) => (
                      <tr key={session._id}>
                        <td>
                          {new Date(session.openedAt).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td>
                          {session.closedAt ? (
                            new Date(session.closedAt).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          ) : (
                            <span className="badge badge-warning">En cours</span>
                          )}
                        </td>
                        <td className="font-bold">{session.openingBalance.toLocaleString()} FCFA</td>
                        <td className="font-bold">
                          {session.closingBalance !== undefined ? 
                            `${session.closingBalance.toLocaleString()} FCFA` : 
                            '-'
                          }
                        </td>
                        <td className="font-bold text-success">{session.totalSales.toLocaleString()} FCFA</td>
                        <td>
                          {session.difference !== undefined ? (
                            <span className={`font-bold ${
                              session.difference === 0 ? 'text-success' :
                              session.difference > 0 ? 'text-info' :
                              'text-error'
                            }`}>
                              {session.difference > 0 ? '+' : ''}{session.difference.toLocaleString()} FCFA
                            </span>
                          ) : '-'}
                        </td>
                        <td>
                          {session.status === 'OPEN' ? (
                            <span className="badge badge-success gap-2">
                              <CheckCircle className="w-3 h-3" />
                              Ouverte
                            </span>
                          ) : (
                            <span className="badge badge-neutral gap-2">
                              <XCircle className="w-3 h-3" />
                              Fermée
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-ghost"
                            onClick={() => handleViewDetails(session)}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Modal Ouverture */}
        {showOpenModal && (
          <dialog open className="modal">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">Ouvrir une Session de Caisse</h3>
              
              <div className="space-y-4">
                <div className="alert alert-info">
                  <AlertTriangle className="w-5 h-5" />
                  <span>Comptez la caisse et saisissez le montant exact</span>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-bold">Solde d'ouverture (FCFA) *</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered input-lg"
                    placeholder="Ex: 50000"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    min="0"
                    step="100"
                  />
                </div>
              </div>

              <div className="modal-action">
                <button
                  className="btn"
                  onClick={() => {
                    setShowOpenModal(false)
                    setOpeningBalance('')
                  }}
                >
                  Annuler
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleOpenSession}
                  disabled={!openingBalance}
                >
                  <CheckCircle className="w-4 h-4" />
                  Ouvrir la Session
                </button>
              </div>
            </div>
            <form method="dialog" className="modal-backdrop">
              <button onClick={() => setShowOpenModal(false)}>close</button>
            </form>
          </dialog>
        )}

        {/* Modal Clôture */}
        {showCloseModal && currentSession && (
          <dialog open className="modal">
            <div className="modal-box max-w-2xl">
              <h3 className="font-bold text-lg mb-4">Clôturer la Session</h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 p-4 bg-base-200 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">Solde d'ouverture</p>
                    <p className="font-bold text-lg">{currentSession.openingBalance.toLocaleString()} FCFA</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Ventes totales</p>
                    <p className="font-bold text-lg text-success">{currentSession.totalSales.toLocaleString()} FCFA</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Solde attendu</p>
                    <p className="font-bold text-lg text-info">
                      {(currentSession.openingBalance + currentSession.totalSales).toLocaleString()} FCFA
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Transactions</p>
                    <p className="font-bold text-lg">{currentSession.totalTransactions}</p>
                  </div>
                </div>

                <div className="alert alert-warning">
                  <AlertTriangle className="w-5 h-5" />
                  <span>Comptez la caisse et saisissez le montant réel</span>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-bold">Solde de clôture (FCFA) *</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered input-lg"
                    placeholder="Montant réel dans la caisse"
                    value={closingBalance}
                    onChange={(e) => setClosingBalance(e.target.value)}
                    min="0"
                    step="100"
                  />
                  {closingBalance && (
                    <label className="label">
                      <span className={`label-text-alt font-bold ${
                        parseFloat(closingBalance) - (currentSession.openingBalance + currentSession.totalSales) === 0 ? 'text-success' :
                        parseFloat(closingBalance) - (currentSession.openingBalance + currentSession.totalSales) > 0 ? 'text-info' :
                        'text-error'
                      }`}>
                        Écart: {(parseFloat(closingBalance) - (currentSession.openingBalance + currentSession.totalSales)).toLocaleString()} FCFA
                      </span>
                    </label>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Notes / Observations</span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered"
                    placeholder="Remarques sur la session..."
                    rows={3}
                    value={closingNotes}
                    onChange={(e) => setClosingNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-action">
                <button
                  className="btn"
                  onClick={() => {
                    setShowCloseModal(false)
                    setClosingBalance('')
                    setClosingNotes('')
                  }}
                >
                  Annuler
                </button>
                <button
                  className="btn btn-warning"
                  onClick={handleCloseSession}
                  disabled={!closingBalance}
                >
                  <XCircle className="w-4 h-4" />
                  Clôturer la Session
                </button>
              </div>
            </div>
            <form method="dialog" className="modal-backdrop">
              <button onClick={() => setShowCloseModal(false)}>close</button>
            </form>
          </dialog>
        )}

        {/* Modal Détails */}
        {showDetailModal && selectedSession && (
          <dialog open className="modal">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">Détails de la Session</h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Ouverte le</p>
                    <p className="font-bold">{new Date(selectedSession.openedAt).toLocaleString('fr-FR')}</p>
                  </div>
                  {selectedSession.closedAt && (
                    <div>
                      <p className="text-sm text-gray-600">Fermée le</p>
                      <p className="font-bold">{new Date(selectedSession.closedAt).toLocaleString('fr-FR')}</p>
                    </div>
                  )}
                </div>

                <div className="divider"></div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Solde d'ouverture</p>
                    <p className="font-bold text-lg">{selectedSession.openingBalance.toLocaleString()} FCFA</p>
                  </div>
                  {selectedSession.closingBalance !== undefined && (
                    <div>
                      <p className="text-sm text-gray-600">Solde de clôture</p>
                      <p className="font-bold text-lg">{selectedSession.closingBalance.toLocaleString()} FCFA</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Ventes totales</p>
                    <p className="font-bold text-lg text-success">{selectedSession.totalSales.toLocaleString()} FCFA</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Transactions</p>
                    <p className="font-bold text-lg">{selectedSession.totalTransactions}</p>
                  </div>
                </div>

                {selectedSession.difference !== undefined && (
                  <div>
                    <p className="text-sm text-gray-600">Écart</p>
                    <p className={`font-bold text-xl ${
                      selectedSession.difference === 0 ? 'text-success' :
                      selectedSession.difference > 0 ? 'text-info' :
                      'text-error'
                    }`}>
                      {selectedSession.difference > 0 ? '+' : ''}{selectedSession.difference.toLocaleString()} FCFA
                    </p>
                  </div>
                )}

                {selectedSession.notes && (
                  <div>
                    <p className="text-sm text-gray-600">Notes</p>
                    <p className="text-sm">{selectedSession.notes}</p>
                  </div>
                )}
              </div>

              <div className="modal-action">
                <button
                  className="btn"
                  onClick={() => {
                    setShowDetailModal(false)
                    setSelectedSession(null)
                  }}
                >
                  Fermer
                </button>
              </div>
            </div>
            <form method="dialog" className="modal-backdrop">
              <button onClick={() => setShowDetailModal(false)}>close</button>
            </form>
          </dialog>
        )}
      </div>
    </Wrapper>
  )
}

