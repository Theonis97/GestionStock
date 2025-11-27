"use client"

import { useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

export default function PageTitle() {
  const { user } = useAuth()

  useEffect(() => {
    if (user?.organizationName) {
      document.title = `${user.organizationName} - Gestion de Stock`
      console.log('📝 Titre mis à jour avec:', user.organizationName)
    } else {
      document.title = 'Intech Stock - Gestion de Stock'
      console.log('📝 Titre par défaut (pas de organizationName)')
    }
  }, [user?.organizationName, user])

  return null
}

