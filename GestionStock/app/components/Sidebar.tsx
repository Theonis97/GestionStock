"use client"
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, ShoppingBasket, ListTree, Building2, Users, Warehouse, Menu, UserPlus, Building, Package, CheckCircle, Truck, Package2, TrendingUp, AlertTriangle, MessageSquare, Settings, MapPin } from 'lucide-react';
import Link from 'next/link'
import { usePathname } from 'next/navigation';
import React, { useEffect, useState } from 'react'

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<any>
  roles?: string[]
}

const Sidebar = () => {
  const { user } = useAuth()
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)


  const navItems: NavItem[] = [
    // Éléments pour tous les rôles
    { href: "/", label: "Tableau de Bord", icon: LayoutDashboard, roles: ['ADMIN', 'GESTIONNAIRE_STOCK', 'LIVREUR', 'GESTIONNAIRE_BOUTIQUE', 'CAISSIERE_BOUTIQUE'] },
    
    // Éléments pour GESTIONNAIRE_STOCK et ADMIN
    { href: "/warehouse", label: "Grand Dépôt", icon: Warehouse, roles: ['ADMIN', 'GESTIONNAIRE_STOCK'] },
    { href: "/warehouse/products/new", label: "Nouveau Produit Dépôt", icon: Package, roles: ['ADMIN', 'GESTIONNAIRE_STOCK'] },
    { href: "/warehouse/assignments", label: "Affectations", icon: CheckCircle, roles: ['ADMIN', 'GESTIONNAIRE_STOCK'] },
    { href: "/boutiques", label: "Boutiques", icon: Building2, roles: ['ADMIN', 'GESTIONNAIRE_STOCK'] },
    { href: "/boutiques/new", label: "Nouvelle Boutique", icon: Building, roles: ['ADMIN', 'GESTIONNAIRE_STOCK'] },
    { href: "/products", label: "Produits", icon: ShoppingBasket, roles: ['ADMIN', 'GESTIONNAIRE_STOCK'] },
    
    // Éléments pour tous les rôles
    { href: "/deliveries", label: "Commandes", icon: Package2, roles: ['ADMIN', 'GESTIONNAIRE_STOCK', 'LIVREUR', 'GESTIONNAIRE_BOUTIQUE', 'CAISSIERE_BOUTIQUE'] },
    { href: "/category", label: "Catégories", icon: ListTree, roles: ['ADMIN', 'GESTIONNAIRE_STOCK', 'GESTIONNAIRE_BOUTIQUE'] },
    { href: "/boutique/products", label: "Mes Produits", icon: Package, roles: ['GESTIONNAIRE_BOUTIQUE'] },
    
    // Éléments spécifiques pour LIVREUR
    { href: "/delivery-persons/stock", label: "Mon Stock", icon: Package, roles: ['LIVREUR'] },
    { href: "/delivery-persons/replenishment", label: "Demandes Réapprovisionnement", icon: TrendingUp, roles: ['LIVREUR'] },
    { href: "/delivery-persons/returns", label: "Retours Produits", icon: AlertTriangle, roles: ['LIVREUR'] },
    
    // Éléments spécifiques pour GESTIONNAIRE_BOUTIQUE
    { href: "/boutique/delivery-persons", label: "Mes Livreurs", icon: Truck, roles: ['GESTIONNAIRE_BOUTIQUE'] },
    { href: "/boutique/replenish-delivery", label: "Réapprovisionner Livreur", icon: UserPlus, roles: ['GESTIONNAIRE_BOUTIQUE'] },
    { href: "/boutique/create-delivery", label: "Créer Livreur", icon: UserPlus, roles: ['GESTIONNAIRE_BOUTIQUE'] },
    { href: "/boutique/request-stock", label: "Demander Stock", icon: AlertTriangle, roles: ['GESTIONNAIRE_BOUTIQUE'] },
    
    // Éléments spécifiques pour CAISSIERE_BOUTIQUE
    { href: "/cashier/my-payments", label: "Mes Paiements", icon: TrendingUp, roles: ['CAISSIERE_BOUTIQUE'] },
    { href: "/cashier/my-delivery-persons", label: "Mes Livreurs", icon: Truck, roles: ['CAISSIERE_BOUTIQUE'] },
    
    // Éléments pour ADMIN seulement
    { href: "/users", label: "Utilisateurs", icon: Users, roles: ['ADMIN'] },
    { href: "/users/new", label: "Nouvel Utilisateur", icon: UserPlus, roles: ['ADMIN'] },
    
    // Éléments WhatsApp (ADMIN et GESTIONNAIRE_STOCK)
    { href: "/whatsapp-orders", label: "Commandes WhatsApp", icon: MessageSquare, roles: ['ADMIN', 'GESTIONNAIRE_STOCK', 'GESTIONNAIRE_BOUTIQUE'] },
    { href: "/whatsapp", label: "Configuration WhatsApp", icon: Settings, roles: ['ADMIN', 'GESTIONNAIRE_STOCK'] },
    
    // Zones de Livraison (ADMIN et GESTIONNAIRE_BOUTIQUE pour Intech Gabon)
    { href: "/delivery-zones", label: "Zones & Carte", icon: MapPin, roles: ['ADMIN', 'GESTIONNAIRE_STOCK', 'GESTIONNAIRE_BOUTIQUE'] },
  ]

  // Filtrer les éléments selon le rôle
  const filteredNavItems = navItems.filter(item => 
    !item.roles || item.roles.includes(user?.role || '')
  )

  const isActive = (href: string) => pathname === href

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 p-6 border-b border-base-300">
        <div className="p-2 bg-primary rounded-lg">
          <img src="/placeholder-product.svg" alt="Logo" className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-xl">{user?.organizationName || 'Intech Stock'}</h1>
          <p className="text-sm text-base-content/70">Gestion de Stock</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {filteredNavItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive(item.href)
                  ? 'bg-primary text-primary-content'
                  : 'hover:bg-base-200 text-base-content'
              }`}
              onClick={() => setIsOpen(false)}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          )
        })}

        {/* Bouton Alimenter le Stock - Visible pour ADMIN et GESTIONNAIRE_STOCK */}
        {(user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK') && (
          <button 
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-base-200 text-base-content w-full text-left"
            onClick={() => {
              const modal = document.getElementById('my_modal_stock') as HTMLDialogElement;
              if (modal) {
                modal.showModal();
              } else {
                console.warn('Modal "my_modal_stock" non trouvée');
              }
            }}
          >
            <Warehouse className="w-5 h-5" />
            <span className="font-medium">Alimenter le Stock</span>
          </button>
        )}
      </nav>

    </div>
  )

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 btn btn-sm btn-primary"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full w-80 bg-base-100 shadow-xl z-50 transform transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:shadow-none
      `}>
        <SidebarContent />
      </div>

    </>
  )
}

export default Sidebar
