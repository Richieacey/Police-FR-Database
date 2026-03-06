import { db } from '../firebase';
import { supabase } from '../supabase';
import { ref as dbRef, push, set, get, child } from 'firebase/database';

const CRIMINAL_COLLECTION = 'criminals';

/**
 * Upload an image to Supabase Storage and return its public URL
 * @param {File} imageFile 
 * @param {string} nin 
 * @returns {Promise<string>} Download URL
 */
export const uploadCriminalPhoto = async (imageFile, nin) => {
    if (!imageFile) throw new Error('No image file provided');

    // Use NIN and timestamp for unique filename
    const filename = `${nin}_${Date.now()}_${imageFile.name}`;

    const { data, error } = await supabase.storage
        .from('criminals')
        .upload(filename, imageFile, {
            cacheControl: '3600',
            upsert: false
        });

    if (error) {
        throw new Error('Error uploading image: ' + error.message);
    }

    const { data: publicUrlData } = supabase.storage
        .from('criminals')
        .getPublicUrl(filename);

    return publicUrlData.publicUrl;
};

/**
 * Add a new criminal to Firebase Realtime Database
 * @param {Object} criminalData - Data containing nin, name, dateOfLastArrest, photoUrl, and faceDescriptor
 * @returns {Promise<string>} The new document ID
 */
export const addCriminal = async (criminalData) => {
    const criminalsListRef = dbRef(db, CRIMINAL_COLLECTION);
    const newCriminalRef = push(criminalsListRef);

    await set(newCriminalRef, {
        ...criminalData,
        createdAt: new Date().toISOString()
    });

    return newCriminalRef.key;
};

/**
 * Fetch all criminals from Firebase Realtime Database
 * @returns {Promise<Array>} List of criminal objects
 */
export const getAllCriminals = async () => {
    const dbRefClient = dbRef(db);
    const snapshot = await get(child(dbRefClient, CRIMINAL_COLLECTION));

    if (snapshot.exists()) {
        const data = snapshot.val();
        // Convert object to array
        return Object.keys(data).map(key => ({
            id: key,
            ...data[key]
        }));
    } else {
        return [];
    }
};
