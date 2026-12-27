/**
 * El controlador de SQL Server y las fotos trabajan en los hilos de Node, que por defecto son 4: con más personas a la vez, las
 * consultas esperarían turno sin que la base esté ocupada. Se fija antes de usar el primero, por eso `main` lo importa antes que nada.
 */
process.env.UV_THREADPOOL_SIZE ??= '32';
