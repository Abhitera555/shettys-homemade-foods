'use client';
import { useEffect, useState } from 'react';
import { Resource } from '@/components/admin/Resource';
import { api } from '@/components/admin/ui';
import { ytId } from '@/components/Gallery';

export default function GalleryAdmin() {
  const [albums, setAlbums] = useState<[string, string][]>([]);
  const [tab, setTab] = useState<'items' | 'albums'>('items');
  useEffect(() => { api('/api/admin/r/gallery_albums?per=200').then((r) => setAlbums((r.rows || []).map((a: any) => [a.id, a.name]))); }, [tab]);
  const thumb = (r: any) => (r.type === 'photo' ? r.url : ytId(r.url) ? `https://i.ytimg.com/vi/${ytId(r.url)}/hqdefault.jpg` : r.poster);
  return (
    <>
      <div className="tools" role="tablist">
        <button type="button" className={'b ' + (tab === 'items' ? 'p' : 'g')} role="tab" aria-selected={tab === 'items'} onClick={() => setTab('items')}>Photos & videos</button>
        <button type="button" className={'b ' + (tab === 'albums' ? 'p' : 'g')} role="tab" aria-selected={tab === 'albums'} onClick={() => setTab('albums')}>Albums</button>
      </div>
      {tab === 'items' ? <Resource key="items" c={{
        table: 'gallery_items', title: 'Gallery & media', singular: 'photo or video', sortable: true, folder: 'gallery',
        sub: 'Shown on the Gallery page. Tick “Show on home page” for the “Inside our kitchen” section; the first one is shown largest. Videos up to 100 MB, or paste a YouTube link.',
        defaults: { type: 'photo', on_home: true, published: true },
        filters: [{ k: 'album_id', label: 'Album', options: [...albums, ['none', 'No album']] }],
        cols: [
          { label: 'Item', render: (r) => <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{thumb(r) ? <img className="th" src={thumb(r)} alt="" /> : <span className="th" />}<span><span className="nm">{r.title || r.caption || '(no caption)'}</span><span className="sub">{r.type === 'video' ? 'Video' : 'Photo'}{r.album ? ' · ' + r.album.name : ''}</span></span></span> },
          { label: 'Status', render: (r) => <>{r.published ? <span className="pill ok">Published</span> : <span className="pill out">Hidden</span>} {r.on_home && <span className="pill info">Home page</span>}</> },
        ],
        fields: [
          { k: 'url', label: 'Photo or video', type: 'media' },
          { k: 'caption', label: 'Caption', type: 'text', placeholder: 'e.g. Roasting chillies for sambar powder' },
          { k: 'title', label: 'Title (optional)', type: 'text' },
          { k: 'alt', label: 'Description for screen readers', type: 'text', hint: 'What’s in the picture, in a few words.' },
          { k: 'album_id', label: 'Album', type: 'select', options: albums, placeholder: 'No album' },
          { k: 'type', label: 'Type', type: 'select', options: [['photo', 'Photo'], ['video', 'Video']] },
          { k: 'poster', label: 'Video cover picture (optional)', type: 'image', show: (r) => r.type === 'video' },
          { k: 'on_home', label: 'Show on home page', type: 'bool' },
          { k: 'published', label: 'Published', type: 'bool' },
        ],
      }} /> : <Resource key="albums" c={{
        table: 'gallery_albums', title: 'Albums', singular: 'album', sortable: true,
        sub: 'Albums group the gallery page, e.g. Our Kitchen, Ingredients, Packaging.', defaults: { enabled: true },
        cols: [{ label: 'Album', k: 'name' }, { label: 'Status', render: (r) => <span className={'pill ' + (r.enabled ? 'ok' : 'out')}>{r.enabled ? 'Shown' : 'Hidden'}</span> }],
        fields: [{ k: 'name', label: 'Name', type: 'text' }, { k: 'slug', label: 'Web address', type: 'slug' }, { k: 'enabled', label: 'Shown', type: 'bool', wide: true }],
      }} />}
    </>
  );
}
