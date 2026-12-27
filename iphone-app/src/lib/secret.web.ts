import * as db from './db';

export const getSecret = async (name: 'code' | 'organizer') => db.get<string | null>(`secret-${name}`, null);
export const setSecret = async (name: 'code' | 'organizer', value: string | null) => db.set(`secret-${name}`, value);
