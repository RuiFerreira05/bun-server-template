export type Result<T, E> = Ok<T> | Err<E>;
export type PromiseResult<T, E> = Promise<Result<T, E>>;
export type Ok<T> = { ok: true; value: T };
export type Err<E> = { ok: false; error: E };

export const Ok = <T>(value: T): Ok<T> => ({ ok: true, value });
export const Err = <E>(error: E): Err<E> => ({ ok: false, error });

export type Option<T> = Some<T> | null;
export type PromiseOption<T> = Promise<Option<T>>;
export type Some<T> = { value: T };
export const Some = <T>(value: T) => ({ value });
export const None = () => null;
