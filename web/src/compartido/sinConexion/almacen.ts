/** Base del navegador (IndexedDB). «lecturas» es lo que se vio; «cola», lo que falta subir. */
type Tabla = 'lecturas' | 'cola';
let abierta: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  abierta ??= new Promise<IDBDatabase>((resolve, reject) => {
    const pedido = indexedDB.open('gp-comercial', 1);
    pedido.onupgradeneeded = () => {
      pedido.result.createObjectStore('lecturas');
      pedido.result.createObjectStore('cola', { keyPath: 'id', autoIncrement: true });
    };
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error ?? new Error('IndexedDB'));
  }).catch((error: unknown) => { abierta = null; throw error; });
  return abierta;
}

/** Termina cuando el navegador confirma que quedó escrito, no antes. */
async function operar<T>(tabla: Tabla, modo: IDBTransactionMode, accion: (almacen: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const base = await abrir();
  return new Promise<T>((resolve, reject) => {
    const transaccion = base.transaction(tabla, modo);
    const pedido = accion(transaccion.objectStore(tabla));
    transaccion.oncomplete = () => resolve(pedido.result);
    transaccion.onabort = () => reject(transaccion.error ?? new Error('IndexedDB'));
  });
}

export const leer = <T>(tabla: Tabla, clave: IDBValidKey): Promise<T | undefined> => operar(tabla, 'readonly', (a) => a.get(clave) as IDBRequest<T | undefined>);
export const todos = <T>(tabla: Tabla): Promise<T[]> => operar(tabla, 'readonly', (a) => a.getAll() as IDBRequest<T[]>);
export const guardar = (tabla: Tabla, valor: unknown, clave?: IDBValidKey): Promise<IDBValidKey> => operar(tabla, 'readwrite', (a) => a.put(valor, clave));
export const borrar = (tabla: Tabla, clave: IDBValidKey): Promise<undefined> => operar(tabla, 'readwrite', (a) => a.delete(clave));
export const vaciar = (tabla: Tabla): Promise<undefined> => operar(tabla, 'readwrite', (a) => a.clear());
