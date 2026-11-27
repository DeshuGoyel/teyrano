import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Upload } from 'lucide-react';
import { API_BASE_URL, api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import type { ListingPhotoTarget, UploadedPropertyPhoto } from '../../types/propertyPhotos';

const MAX_FILE_BYTES = 8 * 1024 * 1024;
type PickerState = 'loading' | 'ready' | 'error' | 'signed-out';

export function ListingPhotoPicker({
  userId,
  onPublished,
}: {
  userId: string | null;
  onPublished?: () => void;
}) {
  const [state, setState] = useState<PickerState>(userId ? 'loading' : 'signed-out');
  const [listings, setListings] = useState<ListingPhotoTarget[]>([]);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [goingLive, setGoingLive] = useState<Record<string, boolean>>({});
  const [uploads, setUploads] = useState<Record<string, UploadedPropertyPhoto[]>>({});
  const [success, setSuccess] = useState<Record<string, string>>({});

  const goLive = async (listing: ListingPhotoTarget) => {
    setError('');
    setSuccess((previous) => ({ ...previous, [listing.id]: '' }));
    setGoingLive((previous) => ({ ...previous, [listing.id]: true }));
    try {
      const updated = await api.goLiveListing(listing.id);
      const nextStatus = String(updated?.status || 'active').toLowerCase();
      setListings((previous) =>
        previous.map((item) => (item.id === listing.id ? { ...item, status: nextStatus } : item)),
      );
      setSuccess((previous) => ({ ...previous, [listing.id]: 'Listing is now active.' }));
      onPublished?.();
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Listing cannot go live until verification evidence is recorded.'));
    } finally {
      setGoingLive((previous) => ({ ...previous, [listing.id]: false }));
    }
  };

  const downloadOriginal = async (propertyId: string, mediaId: string) => {
    try {
      const { blob, filename } = await api.downloadPropertyPhotoOriginal(propertyId, mediaId);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'The original photo could not be downloaded.'));
    }
  };

  useEffect(() => {
    let current = true;
    if (!userId) {
      setState('signed-out');
      setListings([]);
      return () => { current = false; };
    }
    setState('loading');
    setError('');
    api.getMyListings()
      .then((items) => {
        if (!current) return;
        // /listings/my also includes named-agent entries; photo writes remain
        // property-owner-only, so only seller-owned rows get a picker.
        setListings(items.filter((item) => item.seller_id === userId));
        setState('ready');
      })
      .catch((cause: unknown) => {
        if (!current) return;
        setError(errorMessage(cause, 'Your listings could not be loaded.'));
        setState('error');
      });
    return () => { current = false; };
  }, [userId]);

  const uploadFiles = async (listing: ListingPhotoTarget, fileList: FileList | null, input: HTMLInputElement) => {
    const files = Array.from(fileList ?? []);
    input.value = '';
    if (!files.length) return;
    setError('');
    setSuccess((previous) => ({ ...previous, [listing.id]: '' }));
    const tooLarge = files.find((file) => file.size > MAX_FILE_BYTES);
    if (tooLarge) {
      setError(`${tooLarge.name} is larger than 8 MiB. Choose a smaller photo.`);
      return;
    }
    setUploading((previous) => ({ ...previous, [listing.id]: true }));
    try {
      let completed = 0;
      for (const file of files) {
        const photo = await api.uploadPropertyPhoto(listing.property_id, file);
        setUploads((previous) => ({ ...previous, [listing.id]: [...(previous[listing.id] ?? []), photo] }));
        completed += 1;
      }
      setSuccess((previous) => ({ ...previous, [listing.id]: `${completed} ${completed === 1 ? 'photo' : 'photos'} uploaded.` }));
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'The photo could not be uploaded. Only the property owner can add photos.'));
    } finally {
      setUploading((previous) => ({ ...previous, [listing.id]: false }));
    }
  };

  return (
    <section aria-labelledby="listing-photo-picker-title" className="rounded-2xl border border-[#E8E6E1] bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-start gap-3">
        <ImagePlus aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#0E7A55]" />
        <div>
          <h2 id="listing-photo-picker-title" className="font-bold text-sm text-[#1D1F1E]">Listing photos</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#5C615D]">
            Upload JPEG, PNG or WebP photos (up to 8 MiB each). We keep the original unchanged and make a lightly adjusted, orientation-corrected display preview. Photos do not publish or verify a listing.
          </p>
        </div>
      </div>
      {state === 'loading' && <p role="status" className="text-xs text-[#5C615D]">Loading your owner listings…</p>}
      {state === 'signed-out' && <p className="text-xs text-[#5C615D]">Sign in to manage photos for your own listings.</p>}
      {state === 'error' && <p role="alert" className="text-xs text-[#8E2A21]">{error}</p>}
      {state === 'ready' && listings.length === 0 && <p className="text-xs text-[#5C615D]">No owner listings are available for photo upload on this account.</p>}
      {state === 'ready' && listings.length > 0 && (
        <div className="space-y-3">
          {listings.map((listing) => {
            const title = listing.property?.title || `Listing ${listing.id.slice(0, 8)}`;
            const busy = Boolean(uploading[listing.id]);
            const photos = uploads[listing.id] ?? [];
            return (
              <div key={listing.id} className="rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] p-3 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-xs text-[#1D1F1E]">{title}</h3>
                  <span className="text-[11px] text-[#5C615D]">{listing.status.replace(/_/g, ' ')}{listing.property?.city ? ` · ${listing.property.city}` : ''}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={`listing-photo-${listing.id}`} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#0E7A55] px-3 text-xs font-semibold text-white hover:bg-[#0A6346] focus-within:ring-2 focus-within:ring-[#0E7A55] focus-within:ring-offset-2">
                    {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Upload aria-hidden="true" className="h-4 w-4" />}
                    {busy ? 'Uploading…' : 'Choose photos'}
                    <input
                      id={`listing-photo-${listing.id}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={busy}
                      className="sr-only"
                      aria-label={`Choose photos for ${title}`}
                      onChange={(event) => { void uploadFiles(listing, event.currentTarget.files, event.currentTarget); }}
                    />
                  </label>
                  {listing.status === 'draft' && (
                    <button
                      type="button"
                      disabled={Boolean(goingLive[listing.id])}
                      onClick={() => { void goLive(listing); }}
                      className="inline-flex min-h-11 items-center rounded-xl border border-[#0E7A55] bg-white px-3 text-xs font-semibold text-[#0A6346] hover:bg-[#E5F3EC] focus-visible:ring-2 focus-visible:ring-[#0E7A55] focus-visible:ring-offset-2 disabled:opacity-50"
                    >
                      {goingLive[listing.id] ? 'Going live…' : 'Go live'}
                    </button>
                  )}
                </div>
                {success[listing.id] && <p role="status" className="text-xs font-medium text-[#0A6346]">{success[listing.id]}</p>}
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {photos.map((photo) => (
                      <figure key={photo.id} className="overflow-hidden rounded-lg border border-[#E8E6E1] bg-white">
                        <img src={new URL(photo.url, API_BASE_URL).toString()} alt={`${title} display-adjusted photo preview`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                        <figcaption className="flex items-center justify-between gap-2 px-2 py-1 text-[10px] text-[#5C615D]">
                          <span>Display-adjusted preview</span>
                          <button type="button" onClick={() => { void downloadOriginal(listing.property_id, photo.id); }} className="font-semibold text-[#0A6346] underline">Download original</button>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {error && state !== 'error' && <p role="alert" className="text-xs text-[#8E2A21]">{error}</p>}
    </section>
  );
}
