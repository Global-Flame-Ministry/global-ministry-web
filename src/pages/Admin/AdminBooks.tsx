import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Pencil, Library, Eye, EyeOff, Star } from 'lucide-react';
import { bookApi } from '../../api/bookApi';
import type { BookDto, CreateBookDto, UpdateBookDto } from '../../types';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import { formatDate as lagosFormatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import { Switch } from '../../components/ui/Switch';
import { NotifyMembersSwitch } from '../../components/admin/NotifyMembersSwitch';
import { AdminButton, AdminDialog, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminPager, AdminToolbar, ConfirmDialog, FilterSelect, StatusTag } from '../../components/admin/AdminUI';

const emptyForm = (): CreateBookDto => ({
  title: '', author: '', description: '', coverImageUrl: '',
  amazonUrl: '', selarUrl: '', price: undefined,
  currency: 'NGN', isFeatured: false, isPublished: false,
});

const CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES', 'ZAR'];

const AdminBooks = () => {

  const t = {
    bg:         'bg-canvas text-ink',
    border:     'border-line',
    subtext:    'text-muted',
    mutedtext:  'text-muted',
    input:      'bg-surface border-control text-ink placeholder:text-muted focus:border-plum',
    row:        'bg-surface hover:bg-canvas border-line',
    btnGhost:   'bg-subtle hover:bg-line',
    modal:      'bg-surface border-line text-ink',
    modalInput: 'bg-canvas border-control text-ink placeholder:text-muted focus:border-plum',
    label:      'text-body',
    toggle:     'bg-control',
    skeleton:   'bg-subtle',
  };

  const [books, setBooks]                     = useState<BookDto[]>([]);
  const [totalCount, setTotalCount]           = useState(0);
  const [isLoading, setIsLoading]             = useState(true);
  const [search, setSearch]                   = useState('');
  const [filterPublished, setFilterPublished] = useState('');
  const [filterFeatured, setFilterFeatured]   = useState('');
  const [pageNumber, setPageNumber]           = useState(1);
  const pageSize = 10;
  const [showForm, setShowForm]               = useState(false);
  const [editing, setEditing]                 = useState<BookDto | null>(null);
  const [form, setForm]                       = useState<CreateBookDto>(emptyForm());
  const [isSaving, setIsSaving]               = useState(false);
  const [deleteTarget, setDeleteTarget]       = useState<BookDto | null>(null);
  const [isDeleting, setIsDeleting]           = useState(false);

  const fetchBooks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await bookApi.adminGetAll({
        title:       search || undefined,
        isPublished: filterPublished === '' ? undefined : filterPublished === 'true',
        isFeatured:  filterFeatured  === '' ? undefined : filterFeatured  === 'true',
        pageNumber, pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setBooks(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load books')); }
    finally { setIsLoading(false); }
  }, [search, filterPublished, filterFeatured, pageNumber]);

  useEffect(() => { fetchBooks(); }, [fetchBooks]);
  useEffect(() => { setPageNumber(1); }, [search, filterPublished, filterFeatured]);

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setShowForm(true); };
  const openEdit = (b: BookDto) => {
    setEditing(b);
    setForm({
      title: b.title, author: b.author, description: b.description ?? '',
      coverImageUrl: b.coverImageUrl ?? '', amazonUrl: b.amazonUrl ?? '',
      selarUrl: b.selarUrl ?? '', price: b.price ?? undefined,
      currency: b.currency, isFeatured: b.isFeatured, isPublished: b.isPublished,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim())  { toast.error('Title is required');  return; }
    if (!form.author.trim()) { toast.error('Author is required'); return; }
    setIsSaving(true);
    try {
      if (editing) {
        const res = await bookApi.update(editing.id, { ...form } as UpdateBookDto);
        if (res.data.isSuccess) { toast.success('Book updated'); setShowForm(false); fetchBooks(); }
      } else {
        const res = await bookApi.create(form);
        if (res.data.isSuccess) { toast.success('Book created'); setShowForm(false); fetchBooks(); }
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to save book')); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await bookApi.delete(deleteTarget.id);
      setBooks(prev => prev.filter(b => b.id !== deleteTarget.id));
      setTotalCount(n => n - 1);
      setDeleteTarget(null);
      toast.success('Book deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete book')); }
    finally { setIsDeleting(false); }
  };

  const togglePublish = async (book: BookDto) => {
    try {
      const res = await bookApi.update(book.id, {
        title: book.title, author: book.author, description: book.description ?? '',
        coverImageUrl: book.coverImageUrl ?? '', amazonUrl: book.amazonUrl ?? '',
        selarUrl: book.selarUrl ?? '', price: book.price ?? undefined,
        currency: book.currency, isFeatured: book.isFeatured, isPublished: !book.isPublished,
      } as UpdateBookDto);
      if (res.data.isSuccess) {
        setBooks(prev => prev.map(b => b.id === book.id ? { ...b, isPublished: !b.isPublished } : b));
        toast.success(book.isPublished ? 'Book unpublished' : 'Book published');
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update book')); }
  };

  const formatDate = (d: string) =>
    lagosFormatDate(d, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatPrice = (price: number | null, currency: string) =>
    price ? `${currency} ${price.toLocaleString()}` : 'Free';

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <AdminPage>

      <AdminHeader
        title="Books"
        count={`${totalCount} ${totalCount === 1 ? 'book' : 'books'}`}
        onRefresh={fetchBooks}
        refreshing={isLoading}
        primary={{ label: 'New book', onClick: openCreate }}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by title or author' }}>
        <FilterSelect label="Published or draft" value={filterPublished} onChange={setFilterPublished}
          options={[{ value: '', label: 'All books' }, { value: 'true', label: 'Published' }, { value: 'false', label: 'Drafts' }]} />
        <FilterSelect label="Featured" value={filterFeatured} onChange={setFilterFeatured}
          options={[{ value: '', label: 'Featured or not' }, { value: 'true', label: 'Featured' }, { value: 'false', label: 'Not featured' }]} />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : books.length === 0 ? (
        <AdminEmpty icon={Library} title="No books found"
          hint={search || filterPublished || filterFeatured ? 'Try a different search or filter.' : undefined}
          action={<AdminButton onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add a book</AdminButton>} />
      ) : (
        <AdminList>
          {books.map((book) => (
            <AdminListItem
              key={book.id}
              media={
                <div className="flex h-20 w-14 items-center justify-center overflow-hidden rounded-md bg-subtle text-muted sm:h-24 sm:w-16">
                  {book.coverImageUrl ? <img src={book.coverImageUrl} alt="" loading="lazy" className="size-full object-cover" /> : <Library className="size-5" aria-hidden="true" />}
                </div>
              }
              title={book.title}
              tags={
                <>
                  <StatusTag tone={book.isPublished ? 'success' : 'warning'}>{book.isPublished ? 'Published' : 'Draft'}</StatusTag>
                  {!!book.isFeatured && <StatusTag tone="accent"><Star className="size-3.5" aria-hidden="true" />Featured</StatusTag>}
                </>
              }
              meta={[`By ${book.author}`, <span className="font-semibold text-ink">{formatPrice(book.price, book.currency)}</span>, `Added ${formatDate(book.createdOn)}`]}
              actions={[
                { label: book.isPublished ? 'Unpublish' : 'Publish', icon: book.isPublished ? EyeOff : Eye, onClick: () => togglePublish(book), ariaLabel: `${book.isPublished ? 'Unpublish' : 'Publish'} ${book.title}` },
                { label: 'Edit', icon: Pencil, onClick: () => openEdit(book), ariaLabel: `Edit ${book.title}` },
                { label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(book), tone: 'danger', ariaLabel: `Delete ${book.title}` },
              ]}
            >
              {!!book.description && <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{book.description}</p>}
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDialog
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit book' : 'New book'}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setShowForm(false)}>Cancel</AdminButton>
            <AdminButton onClick={handleSave} loading={isSaving}>{editing ? 'Save changes' : 'Create book'}</AdminButton>
          </>
        }
      >
            <div className="space-y-5">
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Title *</label>
                <input type="text" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. The Purpose Driven Life"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
              </div>
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Author *</label>
                <input type="text" value={form.author} onChange={e => setForm(p => ({ ...p, author: e.target.value }))}
                  placeholder="e.g. Rick Warren"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Price</label>
                  <input type="number" value={form.price ?? ''} min={0}
                    onChange={e => setForm(p => ({ ...p, price: e.target.value ? Number(e.target.value) : undefined }))}
                    placeholder="0.00"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
                </div>
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Currency</label>
                  <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none appearance-none ${t.modalInput}`}>
                    {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Description</label>
                <textarea rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Brief description of the book..."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none resize-none ${t.modalInput}`} />
              </div>

              <ImageUpload purpose="books" value={form.coverImageUrl || ''} onChange={url => setForm(p => ({ ...p, coverImageUrl: url ?? undefined }))} label="Cover Image" />

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Amazon URL</label>
                <input type="url" value={form.amazonUrl} onChange={e => setForm(p => ({ ...p, amazonUrl: e.target.value }))}
                  placeholder="https://amazon.com/dp/..."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
              </div>
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Selar URL</label>
                <input type="url" value={form.selarUrl} onChange={e => setForm(p => ({ ...p, selarUrl: e.target.value }))}
                  placeholder="https://selar.co/..."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
              </div>

              <Switch checked={form.isFeatured} onToggle={() => setForm(p => ({ ...p, isFeatured: !p.isFeatured }))}><Star className="w-4 h-4 text-plum" /> Featured book</Switch>

              <Switch checked={form.isPublished} onToggle={() => setForm(p => ({ ...p, isPublished: !p.isPublished }))}>{form.isPublished ? 'Published — visible on website' : 'Draft — hidden from website'}</Switch>

              <NotifyMembersSwitch
                checked={!!form.notifyMembers}
                onToggle={() => setForm(p => ({ ...p, notifyMembers: !p.notifyMembers }))}
                note="Only when the book is published."
              />
            </div>

      </AdminDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this book?"
        message={<>“{deleteTarget?.title}” will move to Recently deleted, where you can restore it.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminBooks;