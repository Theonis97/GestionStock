"use client"
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Shield, Users, Zap } from 'lucide-react'

type PublicMetrics = {
  totalUsers: number
  totalAdmins: number
  totalBoutiques: number
  totalDeliveryPersons: number
  totalOrders: number
  deliveredOrders: number
  monthlyOrders: number
  monthlyEvolution: number | null
  averageBoutiquesPerClient: number
}

const integerFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0
})

const formatInteger = (value?: number) => integerFormatter.format(value ?? 0)

const features = [
  {
    title: 'Pilotage multi-boutiques',
    description:
      'Créez vos points de vente, invitez vos équipes et centralisez les commandes, stocks et encaissements dans une seule interface.',
    icon: Users
  },
  {
    title: 'Traçabilité en temps réel',
    description:
      'Historique complet des livraisons, clôtures caissières, commissions livreurs et alertes stock pour décider vite.',
    icon: Shield
  },
  {
    title: 'Automations intelligentes',
    description:
      'Assignation des commandes selon les stocks disponibles, calcul automatique des commissions et alertes proactives.',
    icon: Zap
  }
]

const steps = [
  {
    label: '01',
    title: 'Créer votre espace',
    description: 'Inscrivez votre enseigne et configurez votre boutique principale en moins de 2 minutes.'
  },
  {
    label: '02',
    title: 'Inviter vos équipes',
    description: 'Ajoutez livreurs, caissières et responsables en leur attribuant des rôles et des droits clairs.'
  },
  {
    label: '03',
    title: 'Automatiser vos opérations',
    description:
      'Suivez les stocks, encaissez, clôturez et pilotez vos performances quotidiennes avec des tableaux de bord vivants.'
  }
]

export default function LandingPage() {
  const [metrics, setMetrics] = useState<PublicMetrics | null>(null)
  const [loadingMetrics, setLoadingMetrics] = useState(true)
  const [metricsError, setMetricsError] = useState<string | null>(null)

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        console.log('📊 Début récupération métriques...')
        const response = await fetch('/api/public/metrics', { cache: 'no-store' })
        console.log('📊 Réponse API:', response.status, response.ok)
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          console.error('❌ Erreur API métriques:', response.status, errorData)
          throw new Error(errorData.details || errorData.error || `Erreur ${response.status}`)
        }
        
        const data = await response.json()
        console.log('✅ Métriques reçues:', data)
        setMetrics(data)
        setMetricsError(null) // Réinitialiser l'erreur en cas de succès
      } catch (error) {
        console.error('❌ Metrics landing:', error)
        const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue'
        setMetricsError(`Impossible de charger les données: ${errorMessage}`)
      } finally {
        setLoadingMetrics(false)
      }
    }

    fetchMetrics()
  }, [])

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Hero */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#EEF2FF] via-white to-[#FDF2FF]">
        <div className="absolute inset-0 pointer-events-none opacity-70">
          <div className="absolute -top-32 right-0 w-[480px] h-[480px] bg-primary/20 blur-[160px]" />
          <div className="absolute top-40 -left-10 w-[320px] h-[320px] bg-secondary/30 blur-[120px]" />
        </div>

        <div className="max-w-6xl mx-auto px-6 pt-20 pb-28 relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-primary/10 text-sm text-slate-600 shadow-sm mb-6">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            Plateforme multi-commerçants
          </div>

          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-primary font-semibold tracking-wide uppercase mb-3">Intech Stock plateforme multi-commerçants</p>
              <h1 className="text-4xl md:text-5xl font-bold leading-tight text-slate-900">
                Gérez vos boutiques, équipes et livraisons avec une interface premium.
              </h1>
              <p className="mt-6 text-lg text-slate-600">
                De l&apos;onboarding administrateur aux clôtures caissières, offrez à chaque métier une expérience moderne
                et unifiée. Multi-tenant par design, prêt pour votre croissance.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                <Link href="/register" className="btn btn-primary btn-lg gap-2">
                  Créer mon espace
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="btn btn-ghost btn-lg text-slate-900 border-slate-200 hover:border-slate-300 hover:bg-white"
                >
                  Déjà client ? Se connecter
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-6 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  Auth multi-rôle sécurisée
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  Alertes stock intelligentes
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  Commissions automatisées
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/10 blur-3xl rounded-full" />
              <div className="relative glass-card bg-white border border-white/60 rounded-3xl p-6 shadow-2xl text-slate-900">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <p className="text-sm text-slate-500">Commandes livrées</p>
                    <p className="text-3xl font-semibold">
                      {loadingMetrics ? '—' : formatInteger(metrics?.deliveredOrders)}
                    </p>
                  </div>
                  <span className="badge badge-success badge-lg text-white bg-success border-0">
                    {loadingMetrics
                      ? 'Chargement...'
                      : metrics?.monthlyEvolution !== null && metrics
                        ? `${metrics.monthlyEvolution > 0 ? '+' : ''}${metrics.monthlyEvolution}% vs mois précédent`
                        : 'Nouveau suivi'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                    <p className="text-sm text-slate-500">Boutiques gérées</p>
                    <p className="text-2xl font-semibold mt-2">
                      {loadingMetrics ? '—' : formatInteger(metrics?.totalBoutiques)}
                    </p>
                    <p className="text-xs text-success mt-1">En production</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                    <p className="text-sm text-slate-500">Commandes du mois</p>
                    <p className="text-2xl font-semibold mt-2">
                      {loadingMetrics ? '—' : formatInteger(metrics?.monthlyOrders)}
                    </p>
                    <p className="text-xs text-success mt-1">
                      {loadingMetrics ? '...' : `${formatInteger(metrics?.deliveredOrders)} livrées`}
                    </p>
                  </div>
                </div>
                <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm text-slate-500 mb-3">Adoption plateforme</p>
                  {loadingMetrics ? (
                    <div className="space-y-3">
                      {[1, 2].map((item) => (
                        <div
                          key={item}
                          className="flex items-center justify-between text-sm bg-white rounded-xl px-3 py-2 border border-slate-100 shadow-sm animate-pulse"
                        >
                          <span className="bg-slate-200 h-4 w-28 rounded" />
                          <span className="bg-slate-200 h-4 w-16 rounded" />
                        </div>
                      ))}
                    </div>
                  ) : metricsError ? (
                    <p className="text-sm text-error">{metricsError}</p>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm bg-white rounded-xl px-3 py-2 border border-slate-100 shadow-sm">
                        <div>
                          <p className="font-medium">Utilisateurs actifs</p>
                          <p className="text-xs text-slate-500">Admins, caissières, livreurs, gestionnaires</p>
                        </div>
                        <span className="text-slate-700 text-lg font-semibold">
                          {formatInteger(metrics?.totalUsers)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm bg-white rounded-xl px-3 py-2 border border-slate-100 shadow-sm">
                        <div>
                          <p className="font-medium">Boutiques gérées</p>
                          <p className="text-xs text-slate-500">
                            Jusqu&apos;à {formatInteger(metrics?.averageBoutiquesPerClient)} par commerçant
                          </p>
                        </div>
                        <span className="text-slate-700 text-lg font-semibold">
                          {formatInteger(metrics?.totalBoutiques)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Stats */}
      <section className="border-t border-slate-100 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8 text-center">
          <div>
            <p className="text-4xl font-semibold text-slate-900">
              {loadingMetrics ? '—' : formatInteger(metrics?.totalAdmins)}
            </p>
            <p className="text-slate-600 mt-2">Admins créateurs</p>
          </div>
          <div>
            <p className="text-4xl font-semibold text-slate-900">
              {loadingMetrics ? '—' : formatInteger(metrics?.totalBoutiques)}
            </p>
            <p className="text-slate-600 mt-2">Boutiques créées</p>
          </div>
          <div>
            <p className="text-4xl font-semibold text-slate-900">
              {loadingMetrics ? '—' : formatInteger(metrics?.totalDeliveryPersons)}
            </p>
            <p className="text-slate-600 mt-2">Livreurs actifs</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="max-w-3xl">
          <p className="text-primary font-semibold uppercase tracking-widest">Modules métiers</p>
          <h2 className="text-3xl md:text-4xl font-bold mt-3">
            Une expérience dédiée pour l&apos;admin, la caissière, les livreurs et vos gestionnaires.
          </h2>
          <p className="mt-4 text-slate-600">
            Chaque rôle dispose d&apos;un tableau de bord pensé pour ses priorités : état des stocks, alertes, clôtures,
            commissions ou encore performance des boutiques.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-3xl border border-slate-100 bg-white p-6 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">{feature.title}</h3>
              <p className="text-slate-600 mt-3">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="bg-slate-50 border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 mb-12">
            <div>
              <p className="text-primary font-semibold uppercase tracking-widest">Onboarding express</p>
              <h2 className="text-3xl md:text-4xl font-bold mt-3">Votre marketplace interne en moins d&apos;une heure.</h2>
            </div>
            <Link href="/login" className="btn btn-primary btn-lg gap-2">
              Créer un espace
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((step) => (
              <div key={step.label} className="rounded-3xl border border-slate-100 bg-white p-6">
                <span className="text-slate-400 font-semibold text-sm">{step.label}</span>
                <h3 className="text-xl font-semibold mt-3">{step.title}</h3>
                <p className="text-slate-600 mt-3">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="rounded-[32px] border border-primary/20 bg-gradient-to-r from-white via-primary/5 to-secondary/10 p-10 shadow-2xl">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Prêt pour la prochaine étape ?</p>
          <h2 className="text-3xl md:text-4xl font-bold mt-4">
            Passez à une gestion multi-boutiques qui impressionne vos équipes autant que vos clients.
          </h2>
          <p className="text-slate-600 mt-4">
            Nous activons votre compte administrateur, importons vos données et formons vos équipes en quelques heures.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/login" className="btn btn-primary btn-lg gap-2">
              Se connecter
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="mailto:hello@intech-stock.com"
              className="btn btn-ghost btn-lg text-slate-900 border-slate-200 hover:border-slate-300 hover:bg-white"
            >
              Parler à un expert
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}

