import { ProductOverviewStats } from '../types';
import React, { useEffect, useState } from 'react'
import { Box, DollarSign, ShoppingCart, Tag } from 'lucide-react';

const ProductOverview = ({ email }: { email: string }) => {
    const [stats, setStats] = useState<ProductOverviewStats | null>(null)
    const [loading, setLoading] = useState(true)

    const fetchStats = async () => {
        try {
            setLoading(true)
            const token = localStorage.getItem('auth_token')
            
            if (!token) {
                console.error('Token d\'authentification manquant')
                return
            }

            // Récupérer les statistiques des produits
            const [productsRes, categoriesRes, stockValueRes] = await Promise.all([
                fetch('/api/warehouse/products', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }),
                fetch('/api/categories', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }),
                fetch('/api/dashboard/stock-value', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                })
            ])

            if (productsRes.ok && categoriesRes.ok && stockValueRes.ok) {
                const [products, categories, stockValueData] = await Promise.all([
                    productsRes.json(),
                    categoriesRes.json(),
                    stockValueRes.json()
                ])

                setStats({
                    totalProducts: products.length,
                    totalCategories: categories.length,
                    stockValue: stockValueData.total?.value || 0,
                    totalTransactions: 0 // TODO: Implémenter le comptage des transactions
                })
            } else {
                console.error('Erreur lors de la récupération des statistiques')
            }
        } catch (error) {
            console.error('Erreur lors du chargement des statistiques:', error)
        } finally {
            setLoading(false)
        }
    }

   function formatNumber(value: number): string {
  return value.toLocaleString("fr-FR"); // Ex : 99 000 ou 1 250 000
}


    useEffect(() => {
        fetchStats()
    }, [])

    return (
        <div>
            {loading ? (
                <div className='flex justify-center items-center w-full'>
                    <span className="loading loading-spinner loading-xl"></span>
                </div>
            ) : stats ? (
                <div className='grid grid-cols-2 gap-4'>

                    <div className='border-2 p-4 border-base-200 rounded-3xl'>
                        <p className='stat-title'>Produits en stock</p>
                        <div className='flex justify-between items-center'>
                            <div className='stat-value'>{stats.totalProducts}</div>
                            <div className='bg-primary/25 p-3 rounded-full'>
                                <Box className='w-5 h-5 text-primary text-3xl' />
                            </div>
                        </div>
                    </div>

                    <div className='border-2 p-4 border-base-200 rounded-3xl'>
                        <p className='stat-title'>Nombre de catégories</p>
                        <div className='flex justify-between items-center'>
                            <div className='stat-value'>{stats.totalCategories}</div>
                            <div className='bg-primary/25 p-3 rounded-full'>
                                <Tag className='w-5 h-5 text-primary text-3xl' />
                            </div>
                        </div>
                    </div>

                    <div className='border-2 p-4 border-base-200 rounded-3xl'>
                        <p className='stat-title'>Valeur totale du stock</p>
                        <div className='flex justify-between items-center'>
                            <div className='stat-value'>{formatNumber (stats.stockValue)} FCFA</div>
                            <div className='bg-primary/25 p-3 rounded-full'>
                                <DollarSign className='w-5 h-5 text-primary text-3xl' />
                            </div>
                        </div>
                    </div>

                    <div className='border-2 p-4 border-base-200 rounded-3xl'>
                        <p className='stat-title'>Total des transactions</p>
                        <div className='flex justify-between items-center'>
                            <div className='stat-value'>{stats.totalTransactions}</div>
                            <div className='bg-primary/25 p-3 rounded-full'>
                                <ShoppingCart className='w-5 h-5 text-primary text-3xl' />
                            </div>
                        </div>
                    </div>

                </div>
            ) : (
                <div className='flex justify-center items-center w-full'>
                    <div className='text-center'>
                        <p className='text-gray-500'>Impossible de charger les statistiques</p>
                        <button 
                            onClick={fetchStats}
                            className='btn btn-primary btn-sm mt-2'
                        >
                            Réessayer
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ProductOverview