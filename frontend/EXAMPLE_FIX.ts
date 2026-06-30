/**
 * AUTOMATIC FIX SCRIPT
 * This file demonstrates how to use getBackendUrl() and getApiEndpoint()
 * 
 * OLD WAY (❌ BROKEN ON NETWORK):
 *   fetch('http://localhost:5000/api/user-management/list')
 * 
 * NEW WAY (✅ WORKS EVERYWHERE):
 *   import { getApiEndpoint } from '@/lib/config';
 *   fetch(getApiEndpoint('/user-management/list'))
 * 
 * FOR IMAGE/FILE URLs:
 *   import { getBackendUrl } from '@/lib/config';
 *   `${getBackendUrl()}/${photoPath}`
 */

import { getBackendUrl, getApiUrl, getApiEndpoint } from '@/lib/config';

// Example API call
export async function fetchUsers() {
  const token = localStorage.getItem('token')
  const response = await fetch(getApiEndpoint('/user-management/list'), {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  return response.json();
}

// Example image URL
export function getPhotoUrl(photoPath: string) {
  return `${getBackendUrl()}/${photoPath}`;
}
