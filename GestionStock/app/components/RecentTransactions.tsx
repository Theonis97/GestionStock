import { Transaction } from '../types';
import React, { useEffect, useState } from 'react'
import EmptyState from './EmptyState'
import TransactionComponent from './TransactionComponent'
import { CaptionsOff } from 'lucide-react';
const RecentTransactions = ({ email }: { email: string }) => {
    const [transactions, setTransactions] = useState<Transaction[]>([])


    const fetchData = async () => {
        try {
            if (email) {
                // TODO: Implement transactions fetch
                setTransactions([])
            }
        } catch (error) {
            console.error(error)
        }
    }

    useEffect(() => {
        if (email)
            fetchData()
    }, [email])

    return (
        <div className='w-full border-2 border-base-200 mt-4 p-4 rounded-3xl'>
            {transactions.length == 0 ? (
                <EmptyState
                    icon={CaptionsOff}
                    title="Aucune transaction"
                    message="Aucune transaction pour le moment"
                />
            ) : (
                <div className=''>
                    <h2 className='text-xl font-bold mb-4'>10 dernières transactions</h2>
                    <div className='space-y-4'>
                        {transactions.map((tx) => (
                            <TransactionComponent key={tx._id} tx={tx} />
                        ))}
                    </div>
                </div>
            )}

        </div>
    )
}

export default RecentTransactions