/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/rules-of-hooks */
"use client";

import React, { useEffect, useState } from "react";
import Wrapper from "../components/Wrapper";
import { Category } from '@/lib/models';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
// Fonctions API pour les catégories
const readCategories = async (email: string) => {
  try {
    const token = localStorage.getItem('auth_token')
    const response = await fetch(`/api/categories?email=${encodeURIComponent(email)}`, {
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    })
    if (response.ok) {
      return await response.json()
    }
    return []
  } catch (error) {
    console.error('Erreur lors de la récupération des catégories:', error)
    return []
  }
}

const createCategory = async (name: string, email: string, description?: string) => {
  try {
    const token = localStorage.getItem('auth_token')
    const response = await fetch('/api/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: JSON.stringify({ name, email, description }),
    })
    if (!response.ok) {
      throw new Error('Erreur lors de la création de la catégorie')
    }
    return await response.json()
  } catch (error) {
    console.error('Erreur lors de la création de la catégorie:', error)
    throw error
  }
}

const updateCategory = async (id: string, email: string, name: string, description?: string) => {
  try {
    const token = localStorage.getItem('auth_token')
    const response = await fetch(`/api/categories/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: JSON.stringify({ name, email, description }),
    })
    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour de la catégorie')
    }
    return await response.json()
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la catégorie:', error)
    throw error
  }
}

const deleteCategory = async (id: string, email: string) => {
  try {
    const token = localStorage.getItem('auth_token')
    const response = await fetch(`/api/categories/${id}`, {
      method: 'DELETE',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    })
    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de la catégorie')
    }
    return await response.json()
  } catch (error) {
    console.error('Erreur lors de la suppression de la catégorie:', error)
    throw error
  }
}
import CategoryModal from "../components/CategoryModal";
import EmptyState from "../components/EmptyState";
import { Pencil, Trash, Group } from 'lucide-react';
const page = () => {
  const { user } = useAuth();
  const email = user?.email as string;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  );
  const [categories, setCategories] = useState<Category[]>([]);

  const loadCategories = async () => {
    if (email) {
      const data = await readCategories(email);
      if (data) setCategories(data);
    }
  };
  useEffect(() => {
    loadCategories();
  }, [email]);

  const openCreateModal = () => {
    setName("");
    setDescription("");
    setEditMode(false);
    (
      document.getElementById("category_modal") as HTMLDialogElement
    )?.showModal();
  };

  const closeModal = () => {
    setName("");
    setDescription("");
    setEditMode(false);
    (document.getElementById("category_modal") as HTMLDialogElement)?.close();
  };

  const handleCreateCategory = async () => {
    setLoading(true);
    if (email) {
      await createCategory(name, email, description);
    }
    await loadCategories();
    closeModal();
    setLoading(false);
    toast.success("Catégorie créée avec succès.");
  };

  const handleUpdateCategory = async () => {
    if (!editingCategoryId) return;
    setLoading(true);
    if (email) {
      await updateCategory(editingCategoryId, email, name, description);
    }
    await loadCategories();
    closeModal();
    setLoading(false);
    toast.success("Catégorie mise à jour avec succès.");
  };

  const openEditModal = (category: Category) => {
    setName(category.name);
    setDescription(category.description || " ");
    setEditMode(true);
    setEditingCategoryId(category._id);
    (
      document.getElementById("category_modal") as HTMLDialogElement
    )?.showModal();
  };

  const handleDeleteCategory = async (categoryId: string) => {
    const confirmDelete = confirm(
      "Voulez-vous vraiment supprimer cette catégorie ? Tous les produits associés seront également supprimés"
    );
    if (!confirmDelete) return;
    await deleteCategory(categoryId, email);
    await loadCategories();
    toast.success("Catégorie supprimée avec succès.");
  };

  return (
    <Wrapper>
      <div>
        <div className="mb-4">
          <button className="btn btn-primary" onClick={openCreateModal}>
            Ajouter une catégorie
          </button>
        </div>
        {categories.length > 0 ? (
          <div>
            {categories.map((category) => (
              <div
                key={category._id}
                className="mb-2 p-5 border-2 border-base-200 rounded-3xl flex justify-between items-center"
              >
                <div>
                  <strong className="text-lg">{category.name}</strong>
                  <div className="text-sm">{category.description}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn btn-sm"
                    onClick={() => openEditModal(category)}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    className="btn btn-sm btn-error"
                    onClick={() => handleDeleteCategory(category._id)}
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Group}
            title="Aucune catégorie disponible"
            message="Commencez par créer votre première catégorie"
          />
        )}
      </div>

      <CategoryModal
        name={name}
        description={description}
        loading={loading}
        onclose={closeModal}
        onChangeName={setName}
        onChangeDescription={setDescription}
        onSubmit={editMode ? handleUpdateCategory : handleCreateCategory}
        editMode={editMode}
      />
    </Wrapper>
  );
};

export default page;
