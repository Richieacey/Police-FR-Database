import { useState, useEffect } from 'react';
import * as faceapi from 'face-api.js';

export const useFaceApi = () => {
    const [isLoaded, setIsLoaded] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadModels = async () => {
            try {
                const MODEL_URL = '/models';
                await Promise.all([
                    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
                    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
                ]);
                setIsLoaded(true);
            } catch (err) {
                console.error('Error loading face-api models:', err);
                setError(err.message);
            }
        };
        loadModels();
    }, []);

    // Returns a 128D Float32Array descriptor
    const getDescriptor = async (imageElement) => {
        if (!isLoaded) throw new Error('Models not loaded yet');

        const detection = await faceapi
            .detectSingleFace(imageElement)
            .withFaceLandmarks()
            .withFaceDescriptor();

        if (!detection) {
            return null;
        }
        return Array.from(detection.descriptor); // Convert Float32Array to standard array for Firestore storage
    };

    // Compare an input descriptor with a database descriptor
    const getMatchDistance = (descriptor1, descriptor2) => {
        if (!descriptor1 || !descriptor2) return Infinity;
        const desc1 = new Float32Array(descriptor1);
        const desc2 = new Float32Array(descriptor2);
        return faceapi.euclideanDistance(desc1, desc2);
    };

    return { isLoaded, error, getDescriptor, getMatchDistance };
};
