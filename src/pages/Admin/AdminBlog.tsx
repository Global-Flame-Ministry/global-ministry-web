import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Eye, EyeOff } from 'lucide-react';
import { blogApi } from '../../api/blogApi';
import type { BlogPostResponseDto } from '../../types';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/apiError';
import { formatDate } from '../../utils/dates';
import BlogPostEditor from '../../components/admin/blog/BlogPostEditor';
import {
  AdminButton, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminPager, AdminToolbar,
  ConfirmDialog, RowThumb, StatusTag,
} from '../../components/admin/AdminUI';
import { FileText, Star } from 'lucide-react';
import { cldUrl } from '../../utils/cloudinary';
import { useAuth } from '../../context/useAuthContext';



const AdminBlog: React.FC = () => {
  const { isMainAdmin, user: me } = useAuth();
  // Other admins can only keep working on their own unpublished drafts.
  const canChange = (p: BlogPostResponseDto) => isMainAdmin || (!p.isPublished && p.authorId === me?.id);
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
      <AdminHeader
        title="Blog"
        count={`${totalCount} ${totalCount === 1 ? 'post' : 'posts'}`}
        description="Articles, testimonies and conference write-ups."
        onRefresh={fetchPosts}
        refreshing={isLoading}
        primary={{ label: 'New post', onClick: () => setEditorPost(null) }}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search posts by title' }} />

      {isLoading ? (
        <AdminListSkeleton />
      ) : posts.length === 0 ? (
        <AdminEmpty icon={FileText} title={search ? 'No posts match your search' : 'No posts yet'}
          action={<AdminButton onClick={() => setEditorPost(null)}><Plus className="size-4" aria-hidden="true" />Write a post</AdminButton>} />
      ) : (
        <AdminList>
          {posts.map((post) => (
            <AdminListItem
              key={post.id}
              media={<RowThumb src={post.coverImageUrl ? cldUrl(post.coverImageUrl, { width: 160, height: 160, crop: 'fill' }) : null} icon={FileText} />}
              title={post.title}
              onOpen={canChange(post) ? () => setEditorPost(post) : undefined}
              tags={
                <>
                  <StatusTag tone={post.isPublished ? 'success' : 'neutral'}>{post.isPublished ? 'Published' : 'Draft'}</StatusTag>
                  {!!post.isFeaturedOnHero && <StatusTag tone="accent"><Star className="size-3.5" aria-hidden="true" />In home hero</StatusTag>}
                  {post.pinnedOrder != null && <StatusTag tone="neutral">Pinned #{post.pinnedOrder}</StatusTag>}
                  {!!post.department && <StatusTag>{post.department}</StatusTag>}
                </>
              }
              meta={[formatDate(post.createdOn, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })]}
              actions={[
                { label: post.isPublished ? 'Unpublish' : 'Publish', icon: post.isPublished ? EyeOff : Eye, onClick: () => togglePublish(post), ariaLabel: `${post.isPublished ? 'Unpublish' : 'Publish'} ${post.title}`, mainAdminOnly: !canChange(post) },
                { label: 'Edit', icon: Pencil, onClick: () => setEditorPost(post), ariaLabel: `Edit ${post.title}`, mainAdminOnly: !canChange(post) },
                { label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(post), tone: 'danger', ariaLabel: `Delete ${post.title}` },
              ]}
            />
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={Math.ceil(totalCount / pageSize)} onChange={setPageNumber} />

      {editorPost !== undefined && (
        <BlogPostEditor
          key={editorPost?.id ?? 'new'}
          post={editorPost}
          featuredPosts={featuredPosts}
          onClose={() => setEditorPost(undefined)}
          onSaved={() => { fetchPosts(); loadFeatured(); }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this post?"
        message={<>“{deleteTarget?.title}” moves to Recently deleted, where you can restore it.</>}
        busy={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminBlog;