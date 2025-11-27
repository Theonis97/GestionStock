
import { useAuth } from '../contexts/AuthContext';
import { ListTree, Menu, PackagePlus, ShoppingBasket, Warehouse, X, LayoutDashboard, Building2, Users, ChevronDown, Search, Bell } from 'lucide-react';
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react'


const Navbar = () => {
    const { user, logout } = useAuth()
    const router = useRouter()

    const pathname = usePathname()
    const [menuOpen, setMenuOpen] = useState(false)
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)

    const navLinks = [
        { href: "/", label: "Tableau de Bord", icon: LayoutDashboard },
        { href: "/warehouse", label: "Grand Dépôt", icon: Warehouse },
        { href: "/warehouse/products/new", label: "Nouveau Produit", icon: PackagePlus },
        { href: "/category", label: "Catégories", icon: ListTree },
        { href: "/boutiques", label: "Boutiques", icon: Building2 },
        { href: "/users", label: "Utilisateurs", icon: Users },
        { href: "/deliveries", label: "Commandes", icon: ShoppingBasket }
    ]


    // Fermer le menu utilisateur quand on clique à l'extérieur
    useEffect(() => {
        const handleClickOutside = () => {
            if (isUserMenuOpen) {
                setIsUserMenuOpen(false)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [isUserMenuOpen])



    const renderLinks = (baseClass: string) => (
        <>
            {navLinks.map(({ href, label, icon: Icon }) => {
                const isActive = pathname === href
                const activeClass = isActive ? 'btn-primary' : 'btn-ghost'
                return (
                    <Link
                        href={href}
                        key={href}
                        className={`${baseClass} ${activeClass} btn-sm flex gap-2 items-center`}
                    >
                        <Icon className='w-4 h-4' />
                        {label}
                    </Link>
                )

            })}

            <button className="btn btn-sm"
                onClick={() => (document.getElementById('my_modal_stock') as HTMLDialogElement).showModal()}>
                <Warehouse className='w-4 h-4' />
                Alimenter le stock
            </button>
        </>
    )

    return (
        <div className='bg-white border-b border-gray-200 px-6 py-4 shadow-sm relative'>
            <div className='flex justify-between items-center'>
                <div className='flex items-center gap-3'>
                    <div className='w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center'>
                        <span className='text-white font-bold text-sm'>I</span>
                    </div>
                </div>

                <button
                    className='btn w-fit sm:hidden btn-sm'
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    <Menu className='w-4 h-4' />
                </button>

                <div className='hidden space-x-4 sm:flex items-center'>
                    {/* Smart Search Bar */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            className="pl-10 pr-4 py-2 w-64 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    {/* Notifications */}
                    <button className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors">
                        <Bell className="w-5 h-5" />
                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
                    </button>
                    
                    {/* Bouton de déconnexion direct */}
                    <button
                        onClick={() => {
                            console.log('🚪 Déconnexion directe...')
                            window.location.href = '/logout'
                        }}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
                        title="Se déconnecter"
                    >
                        🚪 Déconnexion
                    </button>
                    
                    {/* User Menu Dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                            className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                                {user?.firstName?.[0]}{user?.lastName?.[0]}
                            </div>
                            <ChevronDown className="w-4 h-4 text-gray-600" />
                        </button>

                        {/* Dropdown Menu */}
                        {isUserMenuOpen && (
                            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                                {/* User Info */}
                                <div className="px-4 py-3 border-b border-gray-100">
                                    <p className="text-sm font-semibold text-gray-900">
                                        Bonjour, <span className="text-blue-600">{user?.firstName}</span>
                                    </p>
                                    <p className="text-xs text-purple-600 font-medium">
                                        {user?.role === 'ADMIN' ? 'Administrateur' : 
                                         user?.role === 'GESTIONNAIRE_STOCK' ? 'Gestionnaire Stock' : 
                                         user?.role === 'LIVREUR' ? 'Livreur' : 
                                         user?.role === 'GESTIONNAIRE_BOUTIQUE' ? 'Gestionnaire Boutique' :
                                         user?.role === 'CAISSIERE_CENTRALE' ? 'Caissière Centrale' :
                                         user?.role === 'CAISSIERE_BOUTIQUE' ? 'Caissière Boutique' : 'Utilisateur'}
                                    </p>
                                </div>

                                {/* Menu simplifié - seulement les informations utilisateur */}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className={`absolute top-0 w-full bg-base-100 h-screen flex flex-col gap-2 p-4 
                transition-all duration-300 sm:hidden z-50 ${menuOpen ? "left-0" : "-left-full"} `}>
                <div className='flex justify-between items-center'>
                    {/* Mobile User Menu */}
                    <div className="relative">
                        <button
                            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                            className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                                {user?.firstName?.[0]}{user?.lastName?.[0]}
                            </div>
                            <ChevronDown className="w-4 h-4 text-gray-600" />
                        </button>

                        {/* Mobile Dropdown Menu */}
                        {isUserMenuOpen && (
                            <div className="absolute left-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                                {/* User Info */}
                                <div className="px-4 py-3 border-b border-gray-100">
                                    <p className="text-sm font-semibold text-gray-900">
                                        Bonjour, <span className="text-blue-600">{user?.firstName}</span>
                                    </p>
                                    <p className="text-xs text-purple-600 font-medium">
                                        {user?.role === 'ADMIN' ? 'Administrateur' : 
                                         user?.role === 'GESTIONNAIRE_STOCK' ? 'Gestionnaire Stock' : 
                                         user?.role === 'LIVREUR' ? 'Livreur' : 
                                         user?.role === 'GESTIONNAIRE_BOUTIQUE' ? 'Gestionnaire Boutique' :
                                         user?.role === 'CAISSIERE_CENTRALE' ? 'Caissière Centrale' :
                                         user?.role === 'CAISSIERE_BOUTIQUE' ? 'Caissière Boutique' : 'Utilisateur'}
                                    </p>
                                </div>

                                {/* Menu simplifié - seulement les informations utilisateur */}
                            </div>
                        )}
                    </div>
                    
                    <button
                        className='btn w-fit sm:hidden btn-sm'
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        <X className='w-4 h-4' />
                    </button>
                </div>
                {renderLinks("btn")}
            </div>

        </div>
    )
}

export default Navbar