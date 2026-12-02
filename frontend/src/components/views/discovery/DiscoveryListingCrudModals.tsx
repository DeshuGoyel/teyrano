import React from 'react';
import {
  Edit, Loader2, Plus,
} from 'lucide-react';
import { ListingPhotoPicker } from '../ListingPhotoPicker';
import type { ListingItem } from './discoveryTypes';

export interface AddListingFormState {
  title: string;
  city: string;
  state_province: string;
  country_code: string;
  property_type: string;
  listing_type: string;
  asking_price: number;
  currency: string;
  bedrooms: number;
  bathrooms: number;
  carpet_area_sqft: number;
  society_name: string;
  description: string;
}

export interface EditListingFormState {
  asking_price: number;
  currency: string;
  title: string;
  city: string;
  bedrooms: number;
  bathrooms: number;
  carpet_area_sqft: number;
  society_name: string;
}

interface DiscoveryListingCrudModalsProps {
  userId?: string;
  showMyDraftsModal: boolean;
  onSetShowMyDraftsModal: (open: boolean) => void;
  showAddModal: boolean;
  onSetShowAddModal: (open: boolean) => void;
  addLoading: boolean;
  addError: string | null;
  addForm: AddListingFormState;
  onSetAddForm: React.Dispatch<React.SetStateAction<AddListingFormState>>;
  onCountryChange: (cCode: string) => void;
  onCreateListing: (e: React.FormEvent) => void;
  editingListing: ListingItem | null;
  onSetEditingListing: (listing: ListingItem | null) => void;
  editLoading: boolean;
  editError: string | null;
  editForm: EditListingFormState;
  onSetEditForm: React.Dispatch<React.SetStateAction<EditListingFormState>>;
  onUpdateListing: (e: React.FormEvent) => void;
  onReloadListings: () => Promise<void>;
}

export const DiscoveryListingCrudModals: React.FC<DiscoveryListingCrudModalsProps> = ({
  userId,
  showMyDraftsModal,
  onSetShowMyDraftsModal,
  showAddModal,
  onSetShowAddModal,
  addLoading,
  addError,
  addForm,
  onSetAddForm,
  onCountryChange,
  onCreateListing,
  editingListing,
  onSetEditingListing,
  editLoading,
  editError,
  editForm,
  onSetEditForm,
  onUpdateListing,
  onReloadListings,
}) => {
  return (
    <>
      {/* Add Listing Modal */}
      {showMyDraftsModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <h3 className="font-bold text-[#1D1F1E] text-base">Owner Listings, Photos &amp; Go-Live</h3>
              <button
                type="button"
                onClick={() => onSetShowMyDraftsModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close my drafts modal"
              >
                ✕
              </button>
            </div>
            <ListingPhotoPicker userId={userId ?? null} onPublished={() => { void onReloadListings(); }} />
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Add New Property Listing</h3>
              </div>
              <button
                type="button"
                onClick={() => onSetShowAddModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {addError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={onCreateListing} className="space-y-4">
              <div>
                <label htmlFor="add-title" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Property Title *
                </label>
                <input
                  id="add-title"
                  type="text"
                  required
                  placeholder="e.g. Luxury 3BHK Apartment with Marina View"
                  value={addForm.title}
                  onChange={(e) => onSetAddForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-country" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Country *
                  </label>
                  <select
                    id="add-country"
                    value={addForm.country_code}
                    onChange={(e) => onCountryChange(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AE">UAE (United Arab Emirates)</option>
                    <option value="IN">India</option>
                    <option value="GB">United Kingdom (London)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="add-city" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    City *
                  </label>
                  <input
                    id="add-city"
                    type="text"
                    required
                    value={addForm.city}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-property-type" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Property Type
                  </label>
                  <select
                    id="add-property-type"
                    value={addForm.property_type}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, property_type: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="apartment">Apartment</option>
                    <option value="villa">Villa</option>
                    <option value="independent_house">Independent House</option>
                    <option value="penthouse">Penthouse</option>
                    <option value="plot">Plot</option>
                    <option value="studio">Studio</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="add-listing-type" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Listing Type
                  </label>
                  <select
                    id="add-listing-type"
                    value={addForm.listing_type}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, listing_type: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="sale">For Sale</option>
                    <option value="rent">For Rent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-price" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Asking Price *
                  </label>
                  <input
                    id="add-price"
                    type="number"
                    min={1}
                    required
                    value={addForm.asking_price}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, asking_price: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="add-currency" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Currency *
                  </label>
                  <select
                    id="add-currency"
                    value={addForm.currency}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, currency: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="INR">INR (Indian Rupee)</option>
                    <option value="USD">USD (US Dollar)</option>
                    <option value="GBP">GBP (British Pound)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="add-bedrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bedrooms
                  </label>
                  <input
                    id="add-bedrooms"
                    type="number"
                    min={0}
                    value={addForm.bedrooms}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, bedrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="add-bathrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bathrooms
                  </label>
                  <input
                    id="add-bathrooms"
                    type="number"
                    min={0}
                    value={addForm.bathrooms}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, bathrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="add-area" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Area (sqft)
                  </label>
                  <input
                    id="add-area"
                    type="number"
                    min={1}
                    value={addForm.carpet_area_sqft}
                    onChange={(e) => onSetAddForm((prev) => ({ ...prev, carpet_area_sqft: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="add-society" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Society / Project / Tower Name
                </label>
                <input
                  id="add-society"
                  type="text"
                  placeholder="e.g. Emaar Beachfront, Marina Gate, Prestige Falcon City"
                  value={addForm.society_name}
                  onChange={(e) => onSetAddForm((prev) => ({ ...prev, society_name: e.target.value }))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div className="pt-3 border-t border-[#E8E6E1] flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => onSetShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] disabled:opacity-50"
                >
                  {addLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>Publish Listing</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {editingListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Edit className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Edit Listing Details</h3>
              </div>
              <button
                type="button"
                onClick={() => onSetEditingListing(null)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={onUpdateListing} className="space-y-4">
              <div>
                <label htmlFor="edit-title" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Property Title
                </label>
                <input
                  id="edit-title"
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => onSetEditForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-price" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Asking Price
                  </label>
                  <input
                    id="edit-price"
                    type="number"
                    min={1}
                    required
                    value={editForm.asking_price}
                    onChange={(e) => onSetEditForm((prev) => ({ ...prev, asking_price: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-currency" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Currency
                  </label>
                  <select
                    id="edit-currency"
                    value={editForm.currency}
                    onChange={(e) => onSetEditForm((prev) => ({ ...prev, currency: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="INR">INR (Indian Rupee)</option>
                    <option value="USD">USD (US Dollar)</option>
                    <option value="GBP">GBP (British Pound)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-city" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    City
                  </label>
                  <input
                    id="edit-city"
                    type="text"
                    required
                    value={editForm.city}
                    onChange={(e) => onSetEditForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-society" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Society / Building
                  </label>
                  <input
                    id="edit-society"
                    type="text"
                    value={editForm.society_name}
                    onChange={(e) => onSetEditForm((prev) => ({ ...prev, society_name: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="edit-bedrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bedrooms
                  </label>
                  <input
                    id="edit-bedrooms"
                    type="number"
                    min={0}
                    value={editForm.bedrooms}
                    onChange={(e) => onSetEditForm((prev) => ({ ...prev, bedrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-bathrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bathrooms
                  </label>
                  <input
                    id="edit-bathrooms"
                    type="number"
                    min={0}
                    value={editForm.bathrooms}
                    onChange={(e) => onSetEditForm((prev) => ({ ...prev, bathrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-area" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Area (sqft)
                  </label>
                  <input
                    id="edit-area"
                    type="number"
                    min={1}
                    value={editForm.carpet_area_sqft}
                    onChange={(e) => onSetEditForm((prev) => ({ ...prev, carpet_area_sqft: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E8E6E1] flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => onSetEditingListing(null)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] disabled:opacity-50"
                >
                  {editLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Edit className="w-3.5 h-3.5" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
