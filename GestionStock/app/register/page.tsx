"use client"

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Phone, ShieldCheck } from 'lucide-react'

const STEP_LABELS = ['Compte administrateur', 'Entreprise', 'Préférences'] as const
const INDUSTRIES = ['Prêt-à-porter', 'Cosmétique', 'Alimentation', 'Électronique', 'Logistique', 'Autre']
const CURRENCIES = ['XOF', 'XAF', 'EUR']
const TIMEZONES = ['Africa/Dakar', 'Africa/Abidjan', 'Africa/Douala', 'Europe/Paris']
const MODULES = ['stock', 'delivery', 'cashier', 'whatsapp']

type WizardState = {
  admin: {
    firstName: string
    lastName: string
    email: string
    phone: string
    password: string
    confirmPassword: string
    otpCode: string
  }
  entreprise: {
    name: string
    industry: string
    address: string
    city: string
    country: string
    currency: string
    timezone: string
  }
  preferences: {
    lowStockThreshold: number
    commissionTemplate: string
    modules: string[]
  }
}

const INITIAL_STATE: WizardState = {
  admin: {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    otpCode: ''
  },
  entreprise: {
    name: '',
    industry: '',
    address: '',
    city: '',
    country: '',
    currency: 'XOF',
    timezone: 'Africa/Dakar'
  },
  preferences: {
    lowStockThreshold: 10,
    commissionTemplate: 'default-tier',
    modules: ['stock', 'delivery', 'cashier']
  }
}

export default function RegisterTenantPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState<WizardState>(INITIAL_STATE)
  const [otpStatus, setOtpStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [otpCountdown, setOtpCountdown] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!otpCountdown) return
    const timer = setInterval(() => setOtpCountdown((value) => Math.max(0, value - 1)), 1000)
    return () => clearInterval(timer)
  }, [otpCountdown])

  const handleAdminChange = (field: keyof WizardState['admin'], value: string) =>
    setFormData((prev) => ({ ...prev, admin: { ...prev.admin, [field]: value } }))
  const handleEntrepriseChange = (field: keyof WizardState['entreprise'], value: string) =>
    setFormData((prev) => ({ ...prev, entreprise: { ...prev.entreprise, [field]: value } }))
  const handlePreferencesChange = (field: keyof WizardState['preferences'], value: any) =>
    setFormData((prev) => ({ ...prev, preferences: { ...prev.preferences, [field]: value } }))

  const toggleModule = (moduleKey: string) =>
    setFormData((prev) => {
      const modules = prev.preferences.modules.includes(moduleKey)
        ? prev.preferences.modules.filter((m) => m !== moduleKey)
        : [...prev.preferences.modules, moduleKey]
      return { ...prev, preferences: { ...prev.preferences, modules } }
    })

  const sendOtp = async () => {
    if (!formData.admin.phone || formData.admin.phone.length < 8) {
      toast.error('Renseignez un numéro de téléphone valide.')
      return
    }
    try {
      setOtpStatus('sending')
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: formData.admin.phone })
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload?.error || 'Impossible d’envoyer le code.')
      setOtpStatus('sent')
      setOtpCountdown(60)
      toast.success('Code envoyé.')
      if (payload?.debugCode) console.log('🔐 OTP:', payload.debugCode)
    } catch (error) {
      setOtpStatus('error')
      toast.error(error instanceof Error ? error.message : 'Erreur OTP.')
    }
  }

  const validateStep = (step: number) => {
    if (step === 1) {
      const { firstName, lastName, email, phone, password, confirmPassword, otpCode } = formData.admin
      if (!firstName || !lastName || !email || !phone || !password) {
        toast.error('Complétez toutes les informations administrateur.')
        return false
      }
      if (password.length < 6) {
        toast.error('Mot de passe trop court.')
        return false
      }
      if (password !== confirmPassword) {
        toast.error('Les mots de passe ne correspondent pas.')
        return false
      }
      if (otpCode.length !== 6) {
        toast.error('Code OTP invalide.')
        return false
      }
    }
    if (step === 2) {
      const { name, city, country } = formData.entreprise
      if (!name || !city || !country) {
        toast.error('Complétez les informations de l\'entreprise.')
        return false
      }
    }
    return true
  }

  const goNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((value) => Math.min(value + 1, STEP_LABELS.length))
    }
  }

  const goPrevious = () => {
    setCurrentStep((value) => Math.max(value - 1, 1))
  }

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return
    try {
      setSubmitting(true)
      const response = await fetch('/api/auth/register-tenant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin: {
            firstName: formData.admin.firstName,
            lastName: formData.admin.lastName,
            email: formData.admin.email,
            phone: formData.admin.phone,
            password: formData.admin.password
          },
          entreprise: formData.entreprise,
          preferences: formData.preferences,
          otpCode: formData.admin.otpCode
        })
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload?.error || 'Erreur lors de la création.')
      setSuccessMessage(payload?.message || 'Espace créé avec succès.')
      localStorage.setItem('auth_token', payload.token)
      document.cookie = `auth_token=${payload.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`
      toast.success('Bienvenue !')
      setTimeout(() => router.push('/'), 1500)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur inattendue.')
    } finally {
      setSubmitting(false)
    }
  }

  const stepIndicator = useMemo(
    () =>
      STEP_LABELS.map((label, index) => {
        const stepNumber = index + 1
        const isActive = currentStep === stepNumber
        const isCompleted = currentStep > stepNumber
        const circleClass = isCompleted
          ? 'bg-success text-white'
          : isActive
            ? 'bg-primary text-white'
            : 'bg-slate-200 text-slate-500'
        const textClass = isActive ? 'text-slate-900 font-semibold' : 'text-slate-500'
        return (
          <div key={label} className="flex-1 flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${circleClass}`}>
              {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : stepNumber}
            </div>
            <p className={`mt-2 text-sm ${textClass}`}>{label}</p>
          </div>
        )
      }),
    [currentStep]
  )

  if (successMessage) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-lg w-full bg-white shadow-xl rounded-3xl p-10 text-center space-y-6">
          <ShieldCheck className="w-14 h-14 text-success mx-auto" />
          <h1 className="text-3xl font-semibold">{successMessage}</h1>
          <p className="text-slate-600">
            Nous préparons votre tableau de bord. Vous serez redirigé automatiquement dans quelques secondes.
          </p>
          <button onClick={() => router.push('/')} className="btn btn-primary btn-wide">
            Accéder à la plateforme
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-slate-500 hover:text-slate-800 inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Retour à l’accueil
          </Link>
          <Link href="/login" className="text-primary font-semibold">
            Déjà un compte ? Se connecter
          </Link>
        </div>

        <div className="rounded-3xl bg-white shadow-xl p-8 space-y-8">
          <div>
            <span className="inline-flex items-center gap-2 text-primary uppercase text-sm tracking-wide font-semibold">
              <Building2 className="w-4 h-4" />
              Intech Stock • Multi-commerçants
            </span>
            <h1 className="mt-3 text-3xl font-bold">Configurez votre espace administrateur</h1>
            <p className="mt-2 text-slate-600">
              Trois étapes pour créer votre entreprise et vos paramètres clés. Vous pourrez créer vos boutiques depuis votre interface.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">{stepIndicator}</div>

          <div className="border border-slate-100 rounded-3xl p-6 bg-slate-50/60 space-y-6">
            {currentStep === 1 && (
              <div className="grid md:grid-cols-2 gap-5">
                <input
                  className="input input-bordered w-full"
                  placeholder="Prénom"
                  value={formData.admin.firstName}
                  onChange={(e) => handleAdminChange('firstName', e.target.value)}
                />
                <input
                  className="input input-bordered w-full"
                  placeholder="Nom"
                  value={formData.admin.lastName}
                  onChange={(e) => handleAdminChange('lastName', e.target.value)}
                />
                <input
                  type="email"
                  className="input input-bordered w-full"
                  placeholder="Email professionnel"
                  value={formData.admin.email}
                  onChange={(e) => handleAdminChange('email', e.target.value)}
                />
                <div className="flex gap-2">
                  <input
                    className="input input-bordered w-full"
                    placeholder="+241..."
                    value={formData.admin.phone}
                    onChange={(e) => handleAdminChange('phone', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={sendOtp}
                    disabled={otpStatus === 'sending' || otpCountdown > 0}
                  >
                    {otpStatus === 'sending' ? 'Envoi...' : otpCountdown > 0 ? `${otpCountdown}s` : 'OTP'}
                  </button>
                </div>
                <input
                  type="password"
                  className="input input-bordered w-full"
                  placeholder="Mot de passe"
                  value={formData.admin.password}
                  onChange={(e) => handleAdminChange('password', e.target.value)}
                />
                <input
                  type="password"
                  className="input input-bordered w-full"
                  placeholder="Confirmez le mot de passe"
                  value={formData.admin.confirmPassword}
                  onChange={(e) => handleAdminChange('confirmPassword', e.target.value)}
                />
                <input
                  className="input input-bordered w-full md:col-span-2"
                  placeholder="Code OTP (6 chiffres)"
                  value={formData.admin.otpCode}
                  maxLength={6}
                  onChange={(e) => handleAdminChange('otpCode', e.target.value.replace(/[^0-9]/g, ''))}
                />
              </div>
            )}

            {currentStep === 2 && (
              <div className="grid md:grid-cols-2 gap-5">
                <input
                  className="input input-bordered w-full md:col-span-2"
                  placeholder="Nom de l'entreprise"
                  value={formData.entreprise.name}
                  onChange={(e) => handleEntrepriseChange('name', e.target.value)}
                />
                <select
                  className="select select-bordered w-full"
                  value={formData.entreprise.industry}
                  onChange={(e) => handleEntrepriseChange('industry', e.target.value)}
                >
                  <option value="">Secteur d'activité</option>
                  {INDUSTRIES.map((industry) => (
                    <option key={industry} value={industry}>
                      {industry}
                    </option>
                  ))}
                </select>
                <input
                  className="input input-bordered w-full"
                  placeholder="Ville"
                  value={formData.entreprise.city}
                  onChange={(e) => handleEntrepriseChange('city', e.target.value)}
                />
                <input
                  className="input input-bordered w-full"
                  placeholder="Pays"
                  value={formData.entreprise.country}
                  onChange={(e) => handleEntrepriseChange('country', e.target.value)}
                />
                <input
                  className="input input-bordered w-full md:col-span-2"
                  placeholder="Adresse du siège social"
                  value={formData.entreprise.address}
                  onChange={(e) => handleEntrepriseChange('address', e.target.value)}
                />
                <select
                  className="select select-bordered w-full"
                  value={formData.entreprise.currency}
                  onChange={(e) => handleEntrepriseChange('currency', e.target.value)}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
                <select
                  className="select select-bordered w-full"
                  value={formData.entreprise.timezone}
                  onChange={(e) => handleEntrepriseChange('timezone', e.target.value)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="label-text font-medium text-slate-700">Seuil stock faible</label>
                    <input
                      type="number"
                      min={1}
                      className="input input-bordered w-full"
                      value={formData.preferences.lowStockThreshold}
                      onChange={(e) =>
                        handlePreferencesChange('lowStockThreshold', Math.max(1, Number(e.target.value) || 1))
                      }
                    />
                  </div>
                  <div>
                    <label className="label-text font-medium text-slate-700">Modèle de commission</label>
                    <select
                      className="select select-bordered w-full"
                      value={formData.preferences.commissionTemplate}
                      onChange={(e) => handlePreferencesChange('commissionTemplate', e.target.value)}
                    >
                      <option value="default-tier">Paliers (par défaut)</option>
                      <option value="flat-commission">Commission fixe</option>
                      <option value="custom">Je personnaliserai plus tard</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="label-text font-medium text-slate-700 mb-2">Modules activés</p>
                  <div className="grid md:grid-cols-2 gap-3">
                    {MODULES.map((module) => (
                      <label
                        key={module}
                        className={`p-4 border rounded-2xl cursor-pointer ${
                          formData.preferences.modules.includes(module) ? 'border-primary bg-primary/5' : 'border-base-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="checkbox checkbox-primary mr-3"
                          checked={formData.preferences.modules.includes(module)}
                          onChange={() => toggleModule(module)}
                        />
                        {module}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-between items-center">
            <button type="button" className="btn btn-ghost" onClick={goPrevious} disabled={currentStep === 1}>
              Retour
            </button>
            {currentStep < STEP_LABELS.length ? (
              <button type="button" className="btn btn-primary" onClick={goNext}>
                Continuer
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Création...' : 'Créer mon espace'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}