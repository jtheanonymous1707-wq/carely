import { supabase } from './supabase';
import { Platform } from 'react-native';


// Buckets
const AVATAR_BUCKET = 'avatars';
const FOOD_IMAGES_BUCKET = 'food_images';

/**
 * Uploads a file to Supabase Storage.
 * Handles ArrayBuffer conversion for React Native.
 */
const uploadFile = async (bucket: string, path: string, uri: string) => {
    try {
        // Read image as ArrayBuffer (React Native Blobs don't serialize correctly for Supabase upload)
        const response = await fetch(uri);
        const arrayBuffer = await response.arrayBuffer();

        if (arrayBuffer.byteLength === 0) {
            throw new Error('Image file is empty (0 bytes). Cannot upload.');
        }
        console.log(`[Storage] Uploading to ${bucket}/${path}, size: ${arrayBuffer.byteLength} bytes`);

        const { data, error } = await supabase.storage
            .from(bucket)
            .upload(path, arrayBuffer, {
                contentType: 'image/jpeg',
                upsert: true,
            });

        if (error) {throw error;}

        const { data: { publicUrl } } = supabase.storage
            .from(bucket)
            .getPublicUrl(path);

        return publicUrl;
    } catch (error) {
        console.error(`Error uploading to ${bucket}:`, error);
        throw error;
    }
};

/**
 * Uploads a user avatar to Supabase Storage
 * @param userId The user's ID
 * @param uri The local file URI of the image
 * @returns The public URL of the uploaded image
 */
export const uploadAvatar = async (userId: string, uri: string): Promise<string> => {
    const path = `${userId}.jpg`;
    return uploadFile(AVATAR_BUCKET, path, uri);
};

/**
 * Deletes a user's avatar from Supabase Storage
 * @param userId The user's ID
 */
export const deleteAvatar = async (userId: string): Promise<void> => {
    try {
        const path = `${userId}.jpg`;
        const { error } = await supabase.storage.from(AVATAR_BUCKET).remove([path]);
        if (error) {throw error;}
    } catch (error) {
        console.error('Error deleting avatar:', error);
        // Don't throw if just not found (optional, but consistent with previous behavior)
    }
};

/**
 * Uploads a food image to Supabase Storage
 * @param userId The user's ID
 * @param uri The local file URI of the image
 * @returns The public URL of the uploaded image
 */
export const uploadFoodImage = async (userId: string, uri: string): Promise<string> => {
    const timestamp = Date.now();
    const path = `${userId}/${timestamp}.jpg`;
    return uploadFile(FOOD_IMAGES_BUCKET, path, uri);
};

/**
 * Deletes a food image from Supabase Storage
 * @param imageUrl The full URL of the image to delete
 */
export const deleteFoodImage = async (imageUrl: string): Promise<void> => {
    try {
        // Extract path from URL
        // URL format: .../storage/v1/object/public/food_images/USER_ID/TIMESTAMP.jpg
        const path = imageUrl.split(`${FOOD_IMAGES_BUCKET}/`).pop();
        if (!path) {return;}

        const { error } = await supabase.storage.from(FOOD_IMAGES_BUCKET).remove([path]);
        if (error) {throw error;}
    } catch (error) {
        console.error('Error deleting food image:', error);
    }
};
