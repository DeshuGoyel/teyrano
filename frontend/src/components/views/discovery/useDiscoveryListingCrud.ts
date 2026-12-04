import React, { useState } from 'react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import { User } from '../../../types/api';
import { ListingItem } from './discoveryTypes';

interface UseDiscoveryListingCrudParams {
  user: User | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  loadListings: () => Promise<void>;
  setListings: React.Dispatch<React.SetStateAction<ListingItem[]>>;
}

const INITIAL_ADD_FORM = {
  title: '',
  city: 'Dubai',
  state_province: 'Dubai',
  country_code: 'AE',
  property_type: 'apartment',
  listing_type: 'sale',
  asking_price: 1850000,
  currency: 'AED',
  bedrooms: 2,
  bathrooms: 2,
  carpet_area_sqft: 1350,
  society_name: '',
  description: '',
};

/**
 * Manages Add, Edit, and Delete listing modal state and API mutations for PropertyDiscoveryView.
 */
export function useDiscoveryListingCrud({
  user,
  showToast,
  loadListings,
  setListings,
}: UseDiscoveryListingCrudParams) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMyDraftsModal, setShowMyDraftsModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addForm, setAddForm] = useState(INITIAL_ADD_FORM);

  const [editingListing, setEditingListing] = useState<ListingItem | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    city: '',
    asking_price: 0,
    currency: 'AED',
    bedrooms: 1,
    bathrooms: 1,
    carpet_area_sqft: 800,
    society_name: '',
  });

  const [deletingListingId, setDeletingListingId] = useState<string | null>(null);

  const handleOpenAdd = () => {
    if (!user) {
      showToast('Please sign in or select a demo role to publish listings', 'error');
      return;
    }
    setShowAddModal(true);
    setAddError(null);
  };

  const handleCountryChange = (cCode: string) => {
    if (cCode === 'IN') {
      setAddForm((prev) => ({
        ...prev,
        country_code: 'IN',
        city: 'Mumbai',
        state_province: 'Maharashtra',
        currency: 'INR',
        asking_price: 25000000,
      }));
    } else if (cCode === 'AE') {
      setAddForm((prev) => ({
        ...prev,
        country_code: 'AE',
        city: 'Dubai',
        state_province: 'Dubai',
        currency: 'AED',
        asking_price: 1850000,
      }));
    } else if (cCode === 'GB') {
      setAddForm((prev) => ({
        ...prev,
        country_code: 'GB',
        city: 'London',
        state_province: 'Greater London',
        currency: 'GBP',
        asking_price: 650000,
      }));
    } else {
      setAddForm((prev) => ({ ...prev, country_code: cCode }));
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to publish a listing.', 'error');
      return;
    }
    if (!addForm.title.trim()) {
      setAddError('Property title is required.');
      return;
    }
    if (addForm.asking_price <= 0) {
      setAddError('Asking price must be greater than 0.');
      return;
    }

    setAddLoading(true);
    setAddError(null);
    try {
      const propPayload = {
        title: addForm.title.trim(),
        address_line1: addForm.society_name.trim() || `${addForm.city} Central`,
        city: addForm.city.trim(),
        state_province: addForm.state_province.trim(),
        postal_code: '00000',
        country_code: addForm.country_code.toUpperCase(),
        property_type: addForm.property_type,
        bedrooms: Number(addForm.bedrooms) || 0,
        bathrooms: Number(addForm.bathrooms) || 0,
        carpet_area_sqft: Number(addForm.carpet_area_sqft) || undefined,
        society_name: addForm.society_name.trim() || undefined,
        description: addForm.description.trim() || undefined,
      };
      const createdProp = await api.createProperty(propPayload);

      const ppsf =
        addForm.carpet_area_sqft && Number(addForm.carpet_area_sqft) > 0
          ? Math.round(Number(addForm.asking_price) / Number(addForm.carpet_area_sqft))
          : undefined;

      const listingPayload = {
        property_id: createdProp.id,
        listing_type: addForm.listing_type,
        asking_price: Number(addForm.asking_price),
        currency: addForm.currency,
        price_per_sqft: ppsf,
        is_negotiable: true,
      };
      const createdListing = await api.createListing(listingPayload);
      const isLive = String(createdListing?.status || '').toLowerCase() === 'active';

      showToast(
        isLive
          ? 'Listing is active in the catalogue.'
          : 'Draft listing saved. Upload verification evidence before going live.',
        isLive ? 'success' : 'info',
      );
      setShowAddModal(false);
      setAddForm(INITIAL_ADD_FORM);
      await loadListings();
    } catch (err) {
      setAddError(errorMessage(err, 'Failed to create listing. Please check permissions or required fields.'));
    } finally {
      setAddLoading(false);
    }
  };

  const openEditModal = (l: ListingItem) => {
    if (!user) {
      showToast('Please sign in to modify listings', 'error');
      return;
    }
    setEditingListing(l);
    setEditError(null);
    setEditForm({
      title: l.property?.title || '',
      city: l.property?.city || 'Dubai',
      asking_price: l.asking_price || 0,
      currency: l.currency || 'AED',
      bedrooms: l.property?.bedrooms ?? 1,
      bathrooms: l.property?.bathrooms ?? 1,
      carpet_area_sqft: l.property?.carpet_area_sqft ?? 1000,
      society_name: l.property?.society_name || '',
    });
  };

  const handleUpdateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    if (!user) {
      showToast('Please sign in to update a listing.', 'error');
      return;
    }
    setEditLoading(true);
    setEditError(null);
    try {
      const ppsf =
        editForm.carpet_area_sqft && Number(editForm.carpet_area_sqft) > 0
          ? Math.round(Number(editForm.asking_price) / Number(editForm.carpet_area_sqft))
          : undefined;

      await api.updateListing(editingListing.id, {
        asking_price: Number(editForm.asking_price),
        currency: editForm.currency,
        price_per_sqft: ppsf,
      });

      if (editingListing.property_id) {
        await api.updateProperty(editingListing.property_id, {
          title: editForm.title.trim(),
          city: editForm.city.trim(),
          bedrooms: Number(editForm.bedrooms) || 0,
          bathrooms: Number(editForm.bathrooms) || 0,
          carpet_area_sqft: Number(editForm.carpet_area_sqft) || undefined,
          society_name: editForm.society_name.trim() || undefined,
        });
      }

      showToast('Listing updated successfully!', 'success');
      setEditingListing(null);
      await loadListings();
    } catch (err) {
      setEditError(errorMessage(err, 'Failed to update listing.'));
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteListing = async (l: ListingItem) => {
    if (!user) {
      showToast('Please sign in to delete a listing.', 'error');
      return;
    }
    const propTitle = l.property?.title || `Listing ${l.id.slice(0, 8)}`;
    if (!window.confirm(`Are you sure you want to delete "${propTitle}"? This cannot be undone.`)) {
      return;
    }

    setDeletingListingId(l.id);
    try {
      await api.deleteListing(l.id);
      setListings((prev) => prev.filter((item) => item.id !== l.id));
      showToast('Listing deleted successfully', 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete listing. Only owner or admin can delete.'), 'error');
    } finally {
      setDeletingListingId(null);
    }
  };

  return {
    showAddModal,
    setShowAddModal,
    showMyDraftsModal,
    setShowMyDraftsModal,
    addLoading,
    addError,
    addForm,
    setAddForm,
    editingListing,
    setEditingListing,
    editLoading,
    editError,
    editForm,
    setEditForm,
    deletingListingId,
    handleOpenAdd,
    handleCountryChange,
    handleCreateListing,
    openEditModal,
    handleUpdateListing,
    handleDeleteListing,
  };
}
