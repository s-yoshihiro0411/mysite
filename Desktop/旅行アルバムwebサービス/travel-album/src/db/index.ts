import Dexie, { type Table } from 'dexie';
import type { Album, Page, CanvasComponent, ImageFile, MyTemplate } from '../types';

class TravelAlbumDB extends Dexie {
  albums!: Table<Album>;
  pages!: Table<Page>;
  components!: Table<CanvasComponent>;
  images!: Table<ImageFile>;
  templates!: Table<MyTemplate>;

  constructor() {
    super('travel-album-db');
    this.version(2).stores({
      albums: 'id, createdAt',
      pages: 'id, albumId, order',
      components: 'id, pageId, zIndex',
      images: 'id',
      templates: 'id, createdAt',
    });
  }
}

export const db = new TravelAlbumDB();

// ─── Albums ───────────────────────────────────────────────────────────────
export async function getAllAlbums(): Promise<Album[]> {
  const albums = await db.albums.orderBy('createdAt').reverse().toArray();
  return albums;
}

export async function getAlbum(id: string): Promise<Album | undefined> {
  return db.albums.get(id);
}

export async function saveAlbum(album: Album): Promise<void> {
  await db.albums.put(album);
}

export async function deleteAlbum(id: string): Promise<void> {
  await db.transaction('rw', [db.albums, db.pages, db.components], async () => {
    const pages = await db.pages.where('albumId').equals(id).toArray();
    for (const page of pages) {
      await db.components.where('pageId').equals(page.id).delete();
    }
    await db.pages.where('albumId').equals(id).delete();
    await db.albums.delete(id);
  });
}

export async function duplicateAlbum(id: string): Promise<Album | undefined> {
  const album = await getAlbum(id);
  if (!album) return undefined;

  const { nanoid } = await import('../utils/nanoid');
  const newAlbumId = nanoid();
  const newAlbum: Album = { ...album, id: newAlbumId, title: album.title + ' (コピー)', createdAt: Date.now(), updatedAt: Date.now() };

  const pages = await getPagesByAlbum(id);
  await db.transaction('rw', [db.albums, db.pages, db.components], async () => {
    await db.albums.put(newAlbum);
    for (const page of pages) {
      const newPageId = nanoid();
      await db.pages.put({ ...page, id: newPageId, albumId: newAlbumId });
      const comps = await db.components.where('pageId').equals(page.id).toArray();
      for (const comp of comps) {
        await db.components.put({ ...comp, id: nanoid(), pageId: newPageId });
      }
    }
  });

  return newAlbum;
}

// ─── Pages ────────────────────────────────────────────────────────────────
export async function getPagesByAlbum(albumId: string): Promise<Page[]> {
  const pages = await db.pages.where('albumId').equals(albumId).toArray();
  return pages.sort((a, b) => a.order - b.order);
}

export async function savePage(page: Page): Promise<void> {
  await db.pages.put(page);
}

export async function savePages(pages: Page[]): Promise<void> {
  await db.pages.bulkPut(pages);
}

export async function deletePage(id: string): Promise<void> {
  await db.transaction('rw', [db.pages, db.components], async () => {
    await db.components.where('pageId').equals(id).delete();
    await db.pages.delete(id);
  });
}

// ─── Components ───────────────────────────────────────────────────────────
export async function getComponentsByPage(pageId: string): Promise<CanvasComponent[]> {
  const comps = await db.components.where('pageId').equals(pageId).toArray();
  return comps.sort((a, b) => a.zIndex - b.zIndex);
}

export async function saveComponent(comp: CanvasComponent): Promise<void> {
  await db.components.put(comp);
}

export async function saveComponents(comps: CanvasComponent[]): Promise<void> {
  await db.components.bulkPut(comps);
}

export async function deleteComponent(id: string): Promise<void> {
  await db.components.delete(id);
}

export async function deleteComponentsByPage(pageId: string): Promise<void> {
  await db.components.where('pageId').equals(pageId).delete();
}

// ─── Images ───────────────────────────────────────────────────────────────
export async function saveImage(image: ImageFile): Promise<void> {
  await db.images.put(image);
}

export async function getImage(id: string): Promise<ImageFile | undefined> {
  return db.images.get(id);
}

export async function deleteImage(id: string): Promise<void> {
  await db.images.delete(id);
}

// ─── My Templates ─────────────────────────────────────────────────────────
export async function getAllTemplates(): Promise<MyTemplate[]> {
  return db.templates.orderBy('createdAt').reverse().toArray();
}

export async function getTemplate(id: string): Promise<MyTemplate | undefined> {
  return db.templates.get(id);
}

export async function saveTemplate(template: MyTemplate): Promise<void> {
  await db.templates.put(template);
}

export async function deleteTemplate(id: string): Promise<void> {
  await db.templates.delete(id);
}
