"use client"
import React from 'react'
import { LucideIcon } from 'lucide-react';
interface EmptyStateProps {
  icon: LucideIcon
  title: string
  message: string
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, message }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="p-4 bg-base-200 rounded-full mb-4">
        <Icon className="w-12 h-12 text-base-content/50" />
      </div>
      <h3 className="text-xl font-semibold text-base-content mb-2">{title}</h3>
      <p className="text-base-content/70 text-center max-w-md">{message}</p>
    </div>
  )
}

export default EmptyState