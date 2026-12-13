import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, RefreshCw, Search, Pencil, Eye, EyeOff } from 'lucide-react';
import { blogApi } from '../../api/blogApi';
import type { BlogPostResponseDto } from '../../types';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/apiError';
import { formatDate } from '../../utils/dates';
import BlogPostEditor from '../../components/admin/blog/BlogPostEditor';
import { AdminHeader, AdminPage, StatusTag } from '../../components/admin/AdminUI';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

const AdminBlog: React.FC = () => {
  const [posts, setPosts] = useState<BlogPostResponseDto[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 10;
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  /** undefined = editor closed, null = new post, otherwise the post being edited. */
  const [editorPost, setEditorPost] = useState<BlogPostResponseDto | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<BlogPostResponseDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [featuredPosts, setFeaturedPosts] = useState<BlogPostResponseDto[]>([]);

  const fetchPosts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await blogApi.getAllBlogPosts({
        pageNumber,
        pageSize,
        searchTerm: search || undefined,
      });
      if (res.data.isSuccess && res.data.data) {
        setPosts(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load blog posts'));
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber, pageSize, search]);

  const loadFeatured = useCallback(async () => {
    try {
      const res = await blogApi.getAllBlogPosts({ featuredOnHero: true, pageSize: 50 });
      if (res.data.isSuccess && res.data.data) {
        setFeaturedPosts(res.data.data.items);
      }
    } catch {
      setFeaturedPosts([]);
    }
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);
  useEffect(() => { loadFeatured(); }, [loadFeatured]);
  useEffect(() => { setPageNumber(1); }, [search]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await blogApi.deleteBlogPost(deleteTarget.id);
      toast.success('Blog post deleted');
      setDeleteTarget(null);
      fetchPosts();
      loadFeatured();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete blog post'));
    } finally {
      setIsDeleting(false);
    }
  };

  const togglePublish = async (post: BlogPostResponseDto) => {
    try {
      const res = await blogApi.togglePublish(post.id);
      if (res.data.isSuccess && res.data.data) {
        setPosts(prev => prev.map(item => item.id === post.id ? res.data.data! : item));
        toast.success(post.isPublished ? 'Post unpublished' : 'Post published');
        loadFeatured();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to toggle publish state'));
    }
  };

  return (
    <AdminPage>
      <div>
        <AdminHeader
          title="Blog"
          description="Articles, testimonies and conference write-ups."
          actions={
            <>
              <Button variant="secondary" icon={<RefreshCw className="size-4" />} onClick={fetchPosts}>Refresh</Button>
              <Button icon={<Plus className="size-4" />} onClick={() => setEditorPost(null)}>New post</Button>
            </>
          }
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search posts by title" aria-label="Search posts by title"
              className="w-full rounded-lg border border-line bg-canvas py-3 pl-11 pr-4 text-sm text-ink outline-none transition focus:border-plum" />
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 text-sm">
              <thead className="bg-canvas">
                <tr>
                  <th className="px-4 py-4 text-left font-semibold text-muted">Title</th>
                  <th className="px-4 py-4 text-left font-semibold text-muted">Department</th>
                  <th className="px-4 py-4 text-left font-semibold text-muted">Status</th>
                  <th className="px-4 py-4 text-left font-semibold text-muted">Created</th>
                  <th className="px-4 py-4 text-right font-semibold text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Loading posts…</td></tr>
                ) : posts.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No posts yet. Use “New post” to write the first one.</td></tr>
                ) : (
                  posts.map(post => (
                    <tr key={post.id} className="border-t border-line hover:bg-canvas">
                      <td className="px-4 py-4 text-ink">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => setEditorPost(post)} className="text-left font-semibold text-ink hover:text-plum hover:underline">
                            {post.title}
                          </button>
                          {!!post.isFeaturedOnHero && <StatusTag tone="accent">On home page</StatusTag>}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-body">{post.department}</td>
                      <td className="px-4 py-4">
                        <StatusTag tone={post.isPublished ? 'success' : 'neutral'}>{post.isPublished ? 'Published' : 'Draft'}</StatusTag>
                      </td>
                      <td className="px-4 py-4 text-body">
                        {formatDate(post.createdOn, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-4 text-right space-x-2">
                        <button type="button" onClick={() => setEditorPost(post)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-canvas text-body transition hover:bg-plum-tint hover:text-plum-hover" title="Edit" aria-label={`Edit ${post.title}`}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => togglePublish(post)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-canvas text-body transition hover:bg-plum-tint hover:text-plum-hover"
                          title={post.isPublished ? 'Unpublish' : 'Publish'} aria-label={`${post.isPublished ? 'Unpublish' : 'Publish'} ${post.title}`}>
                          {post.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(post)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-canvas text-body transition hover:bg-danger-tint hover:text-danger" title="Delete" aria-label={`Delete ${post.title}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-body">Showing {posts.length} of {totalCount} posts</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber(p => Math.max(1, p - 1))}
              className="rounded-lg border border-line bg-canvas px-4 py-3 text-sm font-semibold text-body transition hover:border-plum hover:text-plum disabled:opacity-50 disabled:cursor-not-allowed">
              Previous
            </button>
            <button type="button" disabled={pageNumber * pageSize >= totalCount} onClick={() => setPageNumber(p => p + 1)}
              className="rounded-lg border border-line bg-canvas px-4 py-3 text-sm font-semibold text-body transition hover:border-plum hover:text-plum disabled:opacity-50 disabled:cursor-not-allowed">
              Next
            </button>
          </div>
        </div>
      </div>

      {editorPost !== undefined && (
        <BlogPostEditor
          key={editorPost?.id ?? 'new'}
          post={editorPost}
          featuredPosts={featuredPosts}
          onClose={() => setEditorPost(undefined)}
          onSaved={() => { fetchPosts(); loadFeatured(); }}
        />
      )}

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete this post?"
        description={deleteTarget ? `“${deleteTarget.title}” moves to Recently deleted, where you can restore it.` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete} loading={isDeleting}>Delete</Button>
          </>
        }
      />
    </AdminPage>
  );
};

export default AdminBlog;