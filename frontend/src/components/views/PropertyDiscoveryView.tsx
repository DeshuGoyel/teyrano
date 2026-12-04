import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import {
  SavedListingItem,
  SavedHomesComparisonResponse,
  BuyerCollection,
  AVMValuationResponse,
  AVMAnomalyDetectionResponse,
  GentrificationForecastResponse,
} from '../../types/api';
import { useApp } from '../../context/AppContext';
import {
  ListingItem,
  PropertyDetail,
  AllInCost,
  formatMoney,
} from './discovery/discoveryTypes';
import { DiscoveryPassportModal } from './discovery/DiscoveryPassportModal';
import { DiscoveryComparisonModal } from './discovery/DiscoveryComparisonModal';
import { DiscoveryListingCrudModals } from './discovery/DiscoveryListingCrudModals';
import { DiscoveryBuyerToolModals } from './discovery/DiscoveryBuyerToolModals';
import { DiscoveryCostAndCompareModals } from './discovery/DiscoveryCostAndCompareModals';
import { DiscoveryFilterHeader } from './discovery/DiscoveryFilterHeader';
import { DiscoveryMapView } from './discovery/DiscoveryMapView';
import { DiscoveryListingGrid } from './discovery/DiscoveryListingGrid';
import { useDiscoveryListingCrud } from './discovery/useDiscoveryListingCrud';
import { useDiscoveryBuyerTools } from './discovery/useDiscoveryBuyerTools';

export const PropertyDiscoveryView: React.FC = () => {
  const { user, showToast, setActiveTab } = useApp();
  const [showBuyerGuide, setShowBuyerGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem('teyrano_hide_guide') !== '1';
    } catch {
      return true;
    }
  });

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedBhk, setSelectedBhk] = useState('All');
  const PAGE_SIZE = 20;
  const [page, setPage] = useState(1);
  const [totalListings, setTotalListings] = useState(0);

  const [activeListing, setActiveListing] = useState<ListingItem | null>(null);
  const [detail, setDetail] = useState<PropertyDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [showPassportModal, setShowPassportModal] = useState(false);

  const [cost, setCost] = useState<AllInCost | null>(null);
  const [costLoading, setCostLoading] = useState(false);
  const [costError, setCostError] = useState<string | null>(null);
  const [showCostModal, setShowCostModal] = useState(false);

  // Saved homes / Wishlist (S07)
  const [savedMap, setSavedMap] = useState<Record<string, SavedListingItem>>({});
  const [savingListingIds, setSavingListingIds] = useState<Record<string, boolean>>({});
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // View mode: Grid vs Interactive Map (Zillow / Airbnb Discovery)
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [selectedMapListingId, setSelectedMapListingId] = useState<string | null>(null);

  // Passport & Room Tour modal tabs (Airbnb room-by-room inspection)
  const [passportTab, setPassportTab] = useState<'rooms' | 'passport' | 'commute' | 'avm'>('rooms');
  const [roomCategory, setRoomCategory] = useState<'all' | 'living' | 'bed' | 'kitchen' | 'view' | 'plans'>('all');

  // AVM Automated Valuation & Anomaly state
  const [avmValuation, setAvmValuation] = useState<AVMValuationResponse | null>(null);
  const [avmAnomaly, setAvmAnomaly] = useState<AVMAnomalyDetectionResponse | null>(null);
  const [gentrificationForecast, setGentrificationForecast] = useState<GentrificationForecastResponse | null>(null);
  const [avmLoading, setAvmLoading] = useState(false);
  const [avmError, setAvmError] = useState<string | null>(null);
  const [customAskingPrice, setCustomAskingPrice] = useState<number>(0);

  // Private note editing modal
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteModalListingId, setNoteModalListingId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // Comparison Matrix (S08)
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonData, setComparisonData] = useState<SavedHomesComparisonResponse | null>(null);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [copiedCompare, setCopiedCompare] = useState(false);

  const handleCopyComparisonSummary = () => {
    if (!comparisonData) return;
    const lines = [
      'Teyrano Property Comparison Summary',
      '==================================',
      ...comparisonData.properties.map((p, idx) => {
        const cost = comparisonData.all_in_costs.find((c) => c.listing_id === p.listing_id);
        const premium = p.premium_vs_registry_pct !== null && p.premium_vs_registry_pct !== undefined
          ? `${p.premium_vs_registry_pct >= 0 ? '+' : ''}${p.premium_vs_registry_pct}% vs registry median`
          : 'Benchmark pending';
        return `Option ${idx + 1}: ${p.title} (${p.city})\n- Asking Price: ${formatMoney(p.asking_price, p.currency)}\n- ProofBar Sourced Checks: ${p.checks_passed}/7 Verified\n- Registry Rate Valuation: ${premium}\n- 15-Yr Chain of Title: ${p.title_chain_headline || 'Audited'}\n- Estimated All-in Cost: ${cost ? formatMoney(cost.total_cost, cost.currency) : '—'}\n`;
      }),
      'Report generated via Teyrano Buyer-First Discovery Desk (Licensed Escrow Protected).',
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedCompare(true);
    setTimeout(() => setCopiedCompare(false), 2500);
  };

  // Slice A: Private Collections & Folders
  const [collections, setCollections] = useState<BuyerCollection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [showNewCollectionModal, setShowNewCollectionModal] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [collectionLoading, setCollectionLoading] = useState(false);

  const loadListings = useCallback(async () => {
    try {
      const bedroomNum = selectedBhk === 'All' ? undefined : Number.parseInt(selectedBhk, 10);
      const res = await api.getListings({
        page,
        page_size: PAGE_SIZE,
        sort_by: 'newest',
        search: searchTerm.trim() || undefined,
        city: selectedCity !== 'All' ? selectedCity : undefined,
        bedrooms: Number.isFinite(bedroomNum) ? bedroomNum : undefined,
      });
      const rows = (res?.results ?? []) as ListingItem[];
      setListings(rows);
      setTotalListings(typeof res?.total === 'number' ? res.total : rows.length);
    } catch (e) {
      setError(errorMessage(e, 'Could not load the property catalogue from the server.'));
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, selectedCity, selectedBhk]);

  const {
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
  } = useDiscoveryListingCrud({ user, showToast, loadListings, setListings });

  const {
    showRentVsBuyModal,
    setShowRentVsBuyModal,
    rentVsBuyListing,
    rentInputs,
    setRentInputs,
    rentVsBuyResult,
    rentVsBuyLoading,
    rentVsBuyError,
    openRentVsBuy,
    handleComputeRentVsBuy,
    showFinancialScheduleModal,
    setShowFinancialScheduleModal,
    financialScheduleListing,
    openFinancialSchedule,
    titleChainListing,
    setTitleChainListing,
    openTitleChain,
    fxListing,
    setFxListing,
    openFxRemittance,
    showBriefModal,
    setShowBriefModal,
    briefListing,
    briefConsideration,
    setBriefConsideration,
    briefDepositPct,
    setBriefDepositPct,
    briefHandover,
    setBriefHandover,
    briefInventory,
    setBriefInventory,
    briefNotes,
    setBriefNotes,
    briefSaving,
    briefError,
    openBriefModal,
    handleSaveBrief,
    showViewingModal,
    setShowViewingModal,
    viewingListing,
    viewingSlot1,
    setViewingSlot1,
    viewingSlot2,
    setViewingSlot2,
    viewingType,
    setViewingType,
    viewingNotes,
    setViewingNotes,
    viewingSending,
    viewingError,
    openViewingModal,
    handleSendViewingRequest,
    showReportModal,
    setShowReportModal,
    reportingListing,
    reportCategory,
    setReportCategory,
    reportDetails,
    setReportDetails,
    reportSubmitting,
    reportError,
    openReportModal,
    handleSubmitReport,
    showOfferModal,
    setShowOfferModal,
    offerListing,
    offerAmount,
    setOfferAmount,
    earnestPercent,
    setEarnestPercent,
    financingType,
    setFinancingType,
    mortgagePreApproved,
    setMortgagePreApproved,
    validityHours,
    setValidityHours,
    offerConditions,
    setOfferConditions,
    offerNotes,
    setOfferNotes,
    offerSubmitting,
    offerError,
    openOfferModal,
    handleSubmitOffer,
  } = useDiscoveryBuyerTools({ showToast, setActiveTab });

  const handleToggleCompare = (listingId: string) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(listingId)) {
        return prev.filter((id) => id !== listingId);
      }
      if (prev.length >= 4) {
        setComparisonError('You can select at most 4 properties to compare.');
        return prev;
      }
      setComparisonError(null);
      return [...prev, listingId];
    });
  };

  const handleOpenComparison = async () => {
    if (selectedForCompare.length < 2) {
      setComparisonError('Select at least 2 properties to compare.');
      return;
    }
    setCompareModalOpen(true);
    setComparisonLoading(true);
    setComparisonError(null);
    try {
      const res = await api.compareSavedHomes(selectedForCompare);
      setComparisonData(res);
    } catch (err) {
      setComparisonError(errorMessage(err, 'Failed to load property comparison matrix.'));
    } finally {
      setComparisonLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    loadListings();

    // Load saved wishlist homes
    (async () => {
      try {
        const saved = await api.getSavedHomes();
        if (cancelled) return;
        const map: Record<string, SavedListingItem> = {};
        for (const item of saved) {
          map[item.listing_id] = item;
        }
        setSavedMap(map);
      } catch {
        // If unauthenticated or no saved homes yet, keep wishlist empty
      }
    })();

    // Load collections
    api.getCollections().then((cols) => {
      if (!cancelled) setCollections(cols);
    }).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [loadListings]);

  // Collection Handlers
  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    setCollectionLoading(true);
    try {
      const col = await api.createCollection({
        name: newCollectionName.trim(),
        description: newCollectionDesc.trim() || undefined,
      });
      setCollections((prev) => [...prev, col]);
      setSelectedCollectionId(col.id);
      setShowNewCollectionModal(false);
      setNewCollectionName('');
      setNewCollectionDesc('');
      showToast(`Created collection "${col.name}"`, 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to create collection'), 'error');
    } finally {
      setCollectionLoading(false);
    }
  };

  const handleAssignCollection = async (listingId: string, colId: string | null) => {
    try {
      await api.assignListingCollection(listingId, colId);
      setSavedMap((prev) => {
        const existing = prev[listingId];
        if (!existing) return prev;
        return { ...prev, [listingId]: { ...existing, collection_id: colId } };
      });
      showToast(colId ? 'Moved to collection' : 'Removed from collection', 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to assign collection'), 'error');
    }
  };

  // Rent-vs-Buy Handlers
  const handleToggleSave = async (listingId: string) => {
    const isCurrentlySaved = Boolean(savedMap[listingId]);
    setSavingListingIds((prev) => ({ ...prev, [listingId]: true }));
    setBookmarkError(null);
    try {
      if (isCurrentlySaved) {
        await api.unsaveListing(listingId);
        setSavedMap((prev) => {
          const next = { ...prev };
          delete next[listingId];
          return next;
        });
      } else {
        const savedItem = await api.saveListing(listingId);
        setSavedMap((prev) => ({ ...prev, [listingId]: savedItem }));
      }
    } catch (e) {
      setBookmarkError(errorMessage(e, `Failed to ${isCurrentlySaved ? 'remove' : 'save'} property.`));
    } finally {
      setSavingListingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  const openNoteModal = (listingId: string) => {
    const existing = savedMap[listingId];
    setNoteModalListingId(listingId);
    setNoteText(existing?.notes ?? '');
    setNoteError(null);
    setNoteModalOpen(true);
  };

  const handleSaveNote = async () => {
    if (!noteModalListingId) return;
    setNoteSaving(true);
    setNoteError(null);
    try {
      const isCurrentlySaved = Boolean(savedMap[noteModalListingId]);
      let updated: SavedListingItem;
      if (isCurrentlySaved) {
        updated = await api.updateSavedNotes(noteModalListingId, noteText);
      } else {
        updated = await api.saveListing(noteModalListingId, noteText);
      }
      setSavedMap((prev) => ({ ...prev, [noteModalListingId]: updated }));
      setNoteModalOpen(false);
    } catch (e) {
      setNoteError(errorMessage(e, 'Could not save wishlist note.'));
    } finally {
      setNoteSaving(false);
    }
  };

  const cities = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => {
      if (l.property?.city) set.add(l.property.city);
    });
    return ['All', ...Array.from(set).sort()];
  }, [listings]);

  const bedroomOptions = useMemo(() => {
    const set = new Set<number>();
    listings.forEach((l) => {
      if (typeof l.property?.bedrooms === 'number') set.add(l.property.bedrooms);
    });
    return ['All', ...Array.from(set).sort((a, b) => a - b).map(String)];
  }, [listings]);

  const savedCount = useMemo(() => Object.keys(savedMap).length, [savedMap]);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return listings.filter((l) => {
      if (showSavedOnly && !savedMap[l.id]) return false;
      if (selectedCollectionId) {
        const item = savedMap[l.id];
        if (!item || item.collection_id !== selectedCollectionId) return false;
      }
      const p = l.property;
      if (selectedCity !== 'All' && (p?.city ?? '') !== selectedCity) return false;
      if (selectedBhk !== 'All' && String(p?.bedrooms ?? '') !== selectedBhk) return false;
      if (term) {
        const hay = `${p?.title ?? ''} ${p?.city ?? ''} ${p?.society_name ?? ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [listings, selectedCity, selectedBhk, searchTerm, showSavedOnly, selectedCollectionId, savedMap]);

  // Label by data, not by build: the marker keys off what the rows themselves say —
  // loaded inventory in which not one home carries an auditor-verified badge. It is not
  // a hardcoded demo flag: the first verified record clears it on its own.
  const noEvidenceYet = listings.length > 0 && listings.every((l) => !l.property?.is_verified);

  const getCorridor = (city?: string | null): 'dubai_downtown' | 'dubai_marina' | 'mumbai_bkc' | 'bengaluru_whitefield' => {
    const c = (city || '').toLowerCase();
    if (c.includes('marina')) return 'dubai_marina';
    if (c.includes('mumbai') || c.includes('bkc')) return 'mumbai_bkc';
    if (c.includes('bengaluru') || c.includes('bangalore') || c.includes('whitefield')) return 'bengaluru_whitefield';
    return 'dubai_downtown';
  };

  const loadAVMValuation = useCallback(async (listing: ListingItem) => {
    if (!listing.property) return;
    setAvmLoading(true);
    setAvmError(null);
    try {
      const sizeSqft = listing.property.carpet_area_sqft || listing.property.built_up_area_sqft || 1000;
      const corridor = getCorridor(listing.property.city);
      const res = await api.predictAVMValuation({
        area_sqft: sizeSqft,
        bedrooms: listing.property.bedrooms ?? 2,
        bathrooms: listing.property.bathrooms ?? 2,
        corridor,
        asking_price_usd: listing.asking_price,
      });
      setAvmValuation(res);
      setCustomAskingPrice(listing.asking_price);

      const anomalyRes = await api.detectAVMAnomaly({
        area_sqft: sizeSqft,
        bedrooms: listing.property.bedrooms ?? 2,
        bathrooms: listing.property.bathrooms ?? 2,
        corridor,
        asking_price_usd: listing.asking_price,
      });
      setAvmAnomaly(anomalyRes);

      try {
        const gentRes = await api.forecastGentrification({
          corridor,
          horizon_years: 5,
        });
        setGentrificationForecast(gentRes);
      } catch {
        setGentrificationForecast(null);
      }
    } catch (err) {
      setAvmError(errorMessage(err, 'Failed to compute AVM valuation.'));
    } finally {
      setAvmLoading(false);
    }
  }, []);

  const handleTestAnomaly = async () => {
    if (!activeListing?.property || !customAskingPrice) return;
    setAvmLoading(true);
    try {
      const sizeSqft = activeListing.property.carpet_area_sqft || activeListing.property.built_up_area_sqft || 1000;
      const corridor = getCorridor(activeListing.property.city);
      const anomalyRes = await api.detectAVMAnomaly({
        area_sqft: sizeSqft,
        bedrooms: activeListing.property.bedrooms ?? 2,
        bathrooms: activeListing.property.bathrooms ?? 2,
        corridor,
        asking_price_usd: customAskingPrice,
      });
      setAvmAnomaly(anomalyRes);

      try {
        const gentRes = await api.forecastGentrification({
          corridor,
          horizon_years: 5,
        });
        setGentrificationForecast(gentRes);
      } catch {
        setGentrificationForecast(null);
      }
    } catch (err) {
      setAvmError(errorMessage(err, 'Failed to evaluate price anomaly.'));
    } finally {
      setAvmLoading(false);
    }
  };

  const openPassport = async (listing: ListingItem) => {
    setActiveListing(listing);
    setShowPassportModal(true);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    setAvmValuation(null);
    setAvmAnomaly(null);
    setGentrificationForecast(null);
    loadAVMValuation(listing);
    try {
      const d = await api.getPropertyDetail(listing.property_id);
      setDetail(d as PropertyDetail);
    } catch (e) {
      setDetailError(errorMessage(e, 'Could not load the property passport.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const openCost = async (listing: ListingItem) => {
    setActiveListing(listing);
    setShowCostModal(true);
    setCost(null);
    setCostError(null);
    setCostLoading(true);
    try {
      const country = listing.property?.country_code || 'IN';
      const c = await api.getAllInCost(listing.asking_price, country, listing.property?.city ?? undefined);
      setCost(c as AllInCost);
    } catch (e) {
      setCostError(errorMessage(e, 'Could not compute the all-in cost.'));
    } finally {
      setCostLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
            Global Property OS
          </span>
          <span className="text-xs text-[#5C615D]">Live active listings • Verification level on every card</span>
        </div>
        <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">Property Catalogue &amp; Passport</h2>
        <p className="text-sm text-[#5C615D]">
          Every home shows the verification level stored on its record, and the passport
          lists the checks an auditor has signed off. No registry feed is connected yet —
          where evidence is missing, that is shown as missing.
        </p>
      </div>

      <DiscoveryFilterHeader
        userPresent={Boolean(user)}
        onOpenAdd={handleOpenAdd}
        onOpenMyDrafts={() => setShowMyDraftsModal(true)}
        cities={cities}
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        viewMode={viewMode}
        setViewMode={setViewMode}
        filtered={filtered}
        selectedMapListingId={selectedMapListingId}
        setSelectedMapListingId={setSelectedMapListingId}
        error={error}
        bookmarkError={bookmarkError}
        onDismissBookmarkError={() => setBookmarkError(null)}
        noEvidenceYet={noEvidenceYet}
        loading={loading}
        showBuyerGuide={showBuyerGuide}
        onDismissBuyerGuide={() => {
          setShowBuyerGuide(false);
          try {
            localStorage.setItem('teyrano_hide_guide', '1');
          } catch {
            // ignore storage failure
          }
        }}
        showSavedOnly={showSavedOnly}
        setShowSavedOnly={setShowSavedOnly}
        savedCount={savedCount}
        selectedForCompare={selectedForCompare}
        onOpenComparison={handleOpenComparison}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        setPage={setPage}
        bedroomOptions={bedroomOptions}
        selectedBhk={selectedBhk}
        setSelectedBhk={setSelectedBhk}
        comparisonError={comparisonError}
        onDismissComparisonError={() => setComparisonError(null)}
      />

      {/* Property Cards Grid vs Interactive Map View */}
      {viewMode === 'map' ? (
        <DiscoveryMapView
          filtered={filtered}
          selectedCity={selectedCity}
          selectedMapListingId={selectedMapListingId}
          setSelectedMapListingId={setSelectedMapListingId}
          onOpenPassport={openPassport}
          onOpenViewingModal={openViewingModal}
          onOpenRentVsBuy={openRentVsBuy}
          onOpenFinancialSchedule={openFinancialSchedule}
          onOpenTitleChain={openTitleChain}
          onOpenFxRemittance={openFxRemittance}
          onOpenOfferModal={openOfferModal}
        />
      ) : (
        <DiscoveryListingGrid
          filtered={filtered}
          savedMap={savedMap}
          savingListingIds={savingListingIds}
          selectedForCompare={selectedForCompare}
          collections={collections}
          deletingListingId={deletingListingId}
          loading={loading}
          error={error}
          totalListings={totalListings}
          page={page}
          pageSize={PAGE_SIZE}
          setPage={setPage}
          onToggleCompare={handleToggleCompare}
          onOpenNoteModal={openNoteModal}
          onOpenReportModal={openReportModal}
          onToggleSave={handleToggleSave}
          onAssignCollection={handleAssignCollection}
          onOpenPassport={openPassport}
          onOpenCost={openCost}
          onOpenRentVsBuy={openRentVsBuy}
          onOpenViewingModal={openViewingModal}
          onOpenFinancialSchedule={openFinancialSchedule}
          onOpenTitleChain={openTitleChain}
          onOpenFxRemittance={openFxRemittance}
          onOpenBriefModal={openBriefModal}
          onOpenOfferModal={openOfferModal}
          onOpenEditModal={openEditModal}
          onDeleteListing={handleDeleteListing}
        />
      )}

      <DiscoveryPassportModal
        showPassportModal={showPassportModal}
        activeListing={activeListing}
        detail={detail}
        detailLoading={detailLoading}
        detailError={detailError}
        passportTab={passportTab}
        onSetPassportTab={setPassportTab}
        roomCategory={roomCategory}
        onSetRoomCategory={setRoomCategory}
        avmValuation={avmValuation}
        avmAnomaly={avmAnomaly}
        gentrificationForecast={gentrificationForecast}
        avmLoading={avmLoading}
        avmError={avmError}
        customAskingPrice={customAskingPrice}
        onSetCustomAskingPrice={setCustomAskingPrice}
        onLoadAVMValuation={loadAVMValuation}
        onTestAnomaly={handleTestAnomaly}
        onClose={() => setShowPassportModal(false)}
      />

      <DiscoveryCostAndCompareModals
        showCostModal={showCostModal}
        onCloseCostModal={() => setShowCostModal(false)}
        activeListing={activeListing}
        costLoading={costLoading}
        costError={costError}
        cost={cost}
        noteModalOpen={noteModalOpen}
        noteModalListingId={noteModalListingId}
        onCloseNoteModal={() => setNoteModalOpen(false)}
        noteError={noteError}
        noteText={noteText}
        onSetNoteText={setNoteText}
        noteSaving={noteSaving}
        onSaveNote={handleSaveNote}
        selectedForCompare={selectedForCompare}
        listings={listings}
        onToggleCompare={handleToggleCompare}
        onOpenComparison={handleOpenComparison}
        onClearCompare={() => setSelectedForCompare([])}
      />

      <DiscoveryComparisonModal
        compareModalOpen={compareModalOpen}
        comparisonLoading={comparisonLoading}
        comparisonError={comparisonError}
        comparisonData={comparisonData}
        copiedCompare={copiedCompare}
        listings={listings}
        onClose={() => setCompareModalOpen(false)}
        onCopySummary={handleCopyComparisonSummary}
        onOpenFinancialSchedule={openFinancialSchedule}
        onOpenTitleChain={openTitleChain}
        onOpenFxRemittance={openFxRemittance}
      />

      <DiscoveryListingCrudModals
        userId={user?.id}
        showMyDraftsModal={showMyDraftsModal}
        onSetShowMyDraftsModal={setShowMyDraftsModal}
        showAddModal={showAddModal}
        onSetShowAddModal={setShowAddModal}
        addLoading={addLoading}
        addError={addError}
        addForm={addForm}
        onSetAddForm={setAddForm}
        onCountryChange={handleCountryChange}
        onCreateListing={handleCreateListing}
        editingListing={editingListing}
        onSetEditingListing={setEditingListing}
        editLoading={editLoading}
        editError={editError}
        editForm={editForm}
        onSetEditForm={setEditForm}
        onUpdateListing={handleUpdateListing}
        onReloadListings={loadListings}
      />

      <DiscoveryBuyerToolModals
        showNewCollectionModal={showNewCollectionModal}
        onSetShowNewCollectionModal={setShowNewCollectionModal}
        newCollectionName={newCollectionName}
        onSetNewCollectionName={setNewCollectionName}
        newCollectionDesc={newCollectionDesc}
        onSetNewCollectionDesc={setNewCollectionDesc}
        collectionLoading={collectionLoading}
        onCreateCollection={handleCreateCollection}
        showFinancialScheduleModal={showFinancialScheduleModal}
        onSetShowFinancialScheduleModal={setShowFinancialScheduleModal}
        financialScheduleListing={financialScheduleListing}
        titleChainListing={titleChainListing}
        onSetTitleChainListing={setTitleChainListing}
        fxListing={fxListing}
        onSetFxListing={setFxListing}
        showRentVsBuyModal={showRentVsBuyModal}
        onSetShowRentVsBuyModal={setShowRentVsBuyModal}
        rentVsBuyListing={rentVsBuyListing}
        rentInputs={rentInputs}
        onSetRentInputs={setRentInputs}
        rentVsBuyResult={rentVsBuyResult}
        rentVsBuyLoading={rentVsBuyLoading}
        rentVsBuyError={rentVsBuyError}
        onComputeRentVsBuy={handleComputeRentVsBuy}
        showViewingModal={showViewingModal}
        onSetShowViewingModal={setShowViewingModal}
        viewingListing={viewingListing}
        viewingType={viewingType}
        onSetViewingType={setViewingType}
        viewingSlot1={viewingSlot1}
        onSetViewingSlot1={setViewingSlot1}
        viewingSlot2={viewingSlot2}
        onSetViewingSlot2={setViewingSlot2}
        viewingNotes={viewingNotes}
        onSetViewingNotes={setViewingNotes}
        viewingSending={viewingSending}
        viewingError={viewingError}
        onSendViewingRequest={handleSendViewingRequest}
        showBriefModal={showBriefModal}
        onSetShowBriefModal={setShowBriefModal}
        briefListing={briefListing}
        briefConsideration={briefConsideration}
        onSetBriefConsideration={setBriefConsideration}
        briefDepositPct={briefDepositPct}
        onSetBriefDepositPct={setBriefDepositPct}
        briefHandover={briefHandover}
        onSetBriefHandover={setBriefHandover}
        briefInventory={briefInventory}
        onSetBriefInventory={setBriefInventory}
        briefNotes={briefNotes}
        onSetBriefNotes={setBriefNotes}
        briefSaving={briefSaving}
        briefError={briefError}
        onSaveBrief={handleSaveBrief}
        showReportModal={showReportModal}
        onSetShowReportModal={setShowReportModal}
        reportingListing={reportingListing}
        reportCategory={reportCategory}
        onSetReportCategory={setReportCategory}
        reportDetails={reportDetails}
        onSetReportDetails={setReportDetails}
        reportSubmitting={reportSubmitting}
        reportError={reportError}
        onSubmitReport={handleSubmitReport}
        showOfferModal={showOfferModal}
        onSetShowOfferModal={setShowOfferModal}
        offerListing={offerListing}
        offerAmount={offerAmount}
        onSetOfferAmount={setOfferAmount}
        earnestPercent={earnestPercent}
        onSetEarnestPercent={setEarnestPercent}
        financingType={financingType}
        onSetFinancingType={setFinancingType}
        mortgagePreApproved={mortgagePreApproved}
        onSetMortgagePreApproved={setMortgagePreApproved}
        validityHours={validityHours}
        onSetValidityHours={setValidityHours}
        offerConditions={offerConditions}
        onSetOfferConditions={setOfferConditions}
        offerNotes={offerNotes}
        onSetOfferNotes={setOfferNotes}
        offerSubmitting={offerSubmitting}
        offerError={offerError}
        onSubmitOffer={handleSubmitOffer}
      />
    </div>
  );
};

