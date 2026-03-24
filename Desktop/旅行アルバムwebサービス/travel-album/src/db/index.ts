import { openDB } from 'idb';
import type { IDBPDatabase } from 'idb';
import type { Album, Page, CanvasComponent, ImageFile } from '../types';

const DB_NAME = 'travel-album-db';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase | null = null;

async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('albums')) {
        const albumStore = db.createObjectStore('albums', { keyPath: 'id' });
        albumStore.createIndex('createdAt', 'createdAt');
      }
      if (!db.objectStoreNames.contains('pages')) {
        const pageStore = db.createObjectStore('pages', { keyPath: 'id' });
        pageStore.createIndex('albumId', 'albumId');
      }
      if (!db.objectStoreNames.contains('components')) {
        const compStore = db.createObjectStore('components', { keyPath: 'id' });
        compStore.createIndex('pageId', 'pageId');
      }
      if (!db.objectStoreNames.contains('images')) {
        db.createObjectStore('images', { keyPath: 'id' });
      }
    },
  });
  return dbInstance;
}

// --- Albums ---
export async function getAllAlbums(): Promise<Album[]> {
  const db = await getDB();
  const albums = await db.getAll('albums');
  return albums.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getAlbum(id: string): Promise<Album | undefined> {
  const db = await getDB();
  return db.get('albums', id);
}

export async function saveAlbum(album: Album): Promise<void> {
  const db = await getDB();
  await db.put('albums', album);
}

export async function deleteAlbum(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['albums', 'pages', 'components'], 'readwrite');
  await tx.objectStore('albums').delete(id);
  const pages = await tx.objectStore('pages').index('albumId').getAll(id);
  for (const page of pages) {
    await tx.objectStore('pages').delete(page.id);
    const comps = await tx.objectStore('components').index('pageId').getAll(page.id);
    for (const comp of comps) {
      await tx.objectStore('components').delete(comp.id);
    }
  }
  await tx.done;
}

// --- Pages ---
export async function getPagesByAlbum(albumId: string): Promise<Page[]> {
  const db = await getDB();
  const pages = await db.getAllFromIndex('pages', 'albumId', albumId);
  return pages.sort((a, b) => a.order - b.order);
}

export async function savePage(page: Page): Promise<void> {
  const db = await getDB();
  await db.put('pages', page);
}

export async function deletePage(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['pages', 'components'], 'readwrite');
  await tx.objectStore('pages').delete(id);
  const comps = await tx.objectStore('components').index('pageId').getAll(id);
  for (const comp of comps) {
    await tx.objectStore('components').delete(comp.id);
  }
  await tx.done;
}

export async function savePages(pages: Page[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('pages', 'readwrite');
  for (const page of pages) {
    await tx.store.put(page);
  }
  await tx.done;
}

// --- Components ---
export async function getComponentsByPage(pageId: string): Promise<CanvasComponent[]> {
  const db = await getDB();
  const comps = await db.getAllFromIndex('components', 'pageId', pageId);
  return comps.sort((a, b) => a.zIndex - b.zIndex);
}

export async function saveComponent(comp: CanvasComponent): Promise<void> {
  const db = await getDB();
  await db.put('components', comp);
}

export async function saveComponents(comps: CanvasComponent[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('components', 'readwrite');
  for (const comp of comps) {
    await tx.store.put(comp);
  }
  await tx.done;
}

export async function deleteComponent(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('components', id);
}

// --- Images ---
export async function saveImage(image: ImageFile): Promise<void> {
  const db = await getDB();
  await db.put('images', image);
}

export async function getImage(id: string): Promise<ImageFile | undefined> {
  const db = await getDB();
  return db.get('images', id);
}

export async function deleteImage(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('images', id);
}
