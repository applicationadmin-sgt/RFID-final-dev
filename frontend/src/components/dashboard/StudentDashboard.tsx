'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import CardRenewalModal from './CardRenewalModal';
import { apiClient } from '@/lib/api';

interface CardData {
  id: string;
  cardNumber: string;
  rfidTag: string;
  photo?: string;
  validity?: string;
  status: 'active' | 'inactive';
  issuedAt?: string;
}

interface EmployeeData {
  firstName: string;
  lastName?: string;
  displayName?: string;
  empId?: string;
  department?: string;
  designation?: string;
  photo?: string;
}

interface UserData {
  role: string;
  email?: string;
  phone?: string;
}

interface ReissueRequest {
  id: string;
  reason: string;
  description?: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  createdAt: string;
  approvedAt?: string;
  rejectedReason?: string;
}

interface StudentDashboardData {
  card?: CardData;
  employee: EmployeeData;
  user: UserData;
}

export default function StudentDashboard() {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [reissueRequests, setReissueRequests] = useState<ReissueRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showReissueModal, setShowReissueModal] = useState(false);

  useEffect(() => {
    fetchCardData();
    fetchReissueRequests();
  }, []);

  const handleReissueRequest = async (formData: FormData) => {
    try {
      const response = await apiClient.createReissueRequest(formData);
      if (response.success) {
        await fetchReissueRequests();
        alert('Your card renewal request has been submitted successfully!');
      } else {
        throw new Error(response.error || 'Failed to submit request');
      }
    } catch (err: any) {
      console.error('Error submitting reissue request:', err);
      throw err;
    }
  };

  const fetchCardData = async () => {
    try {
      // Use apiClient instead of direct fetch to benefit from token refresh
      const response = await apiClient.getMyCard();
      
      if (response.success) {
        setData(response.data);
      } else {
        throw new Error(response.error || 'Failed to fetch card data');
      }
    } catch (err: any) {
      console.error('Error fetching card data:', err);
      if (err.response?.status === 404) {
        // No card found - this is okay for students who haven't been issued a card yet
        setData({
          card: undefined,
          employee: { firstName: '', lastName: '' },
          user: { role: 'student' }
        });
      } else {
        setError(err.message || 'Failed to load card data');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchReissueRequests = async () => {
    try {
      // Check if we need to fetch reissue requests
      const response = await apiClient.getMyReissueRequests();
      
      if (response.success) {
        setReissueRequests(response.data || []);
      }
    } catch (err) {
      console.error('Error fetching reissue requests:', err);
      // Don't set as error, just log it since this might be expected for students without requests
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const isCardExpired = (validity?: string) => {
    if (!validity) return false;
    return new Date(validity) < new Date();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600';
      case 'inactive': return 'text-red-600';
      case 'pending': return 'text-yellow-600';
      case 'approved': return 'text-green-600';
      case 'rejected': return 'text-red-600';
      case 'completed': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-12 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-full flex items-center justify-center mx-auto mb-6">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
            </div>
            <h3 className="text-xl font-bold text-[#011f4b] mb-2">Loading Dashboard</h3>
            <p className="text-[#03396c]">Fetching your card information...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] p-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-red-200 p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                <svg className="h-6 w-6 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-1">Error Loading Dashboard</h3>
                <p className="text-red-600 font-medium">{error}</p>
              </div>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { card, employee, user } = data;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-[#011f4b] via-[#005b96] to-[#6497b1] rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8 text-white">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
              <span className="text-3xl">🎓</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Welcome, {employee.displayName || `${employee.firstName} ${employee.lastName || ''}`.trim()}
              </h1>
              <div className="flex items-center gap-1 text-[#b3cde0] font-medium">
                {employee.designation && <><span>💼</span> <span>{employee.designation}</span> <span>•</span></>}
                {employee.department && <><span>🏛️</span> <span>{employee.department}</span> <span>•</span></>}
                {employee.empId && <><span>🎫</span> <span>ID: {employee.empId}</span></>}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* ID Card Section */}
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
                <h2 className="text-xl font-bold text-[#011f4b]">My ID Card</h2>
              </div>
              {card && (
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  card.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {card.status.toUpperCase()}
                </span>
              )}
            </div>
              {card ? (
                <div className="space-y-6">
                  {/* Card Visual */}
                  <div className="bg-gradient-to-br from-[#005b96] via-[#6497b1] to-[#b3cde0] rounded-2xl p-8 text-white shadow-xl">
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex-1">
                        <h3 className="font-bold text-xl mb-2">
                          {employee.displayName || `${employee.firstName} ${employee.lastName || ''}`.trim()}
                        </h3>
                        <p className="text-white/90 text-sm mb-1 flex items-center gap-2">
                          <span>💼</span>
                          {employee.designation}
                        </p>
                        <p className="text-white/90 text-sm flex items-center gap-2">
                          <span>🏛️</span>
                          {employee.department}
                        </p>
                      </div>
                      {(card.photo || employee.photo) && (
                        <div className="w-20 h-24 bg-white/20 backdrop-blur-sm rounded-xl border-2 border-white/30 flex items-center justify-center overflow-hidden">
                          <img 
                            src={card.photo || employee.photo} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                    <div className="border-t border-white/30 pt-6">
                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <p className="text-white/80 text-xs font-medium uppercase tracking-wider mb-1">Card Number</p>
                          <p className="font-mono text-lg font-bold">{card.cardNumber}</p>
                        </div>
                        <div>
                          <p className="text-white/80 text-xs font-medium uppercase tracking-wider mb-1">Employee ID</p>
                          <p className="font-mono text-lg font-bold">{employee.empId}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border border-[#b3cde0]/30 p-6">
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <p className="text-[#6497b1] text-sm font-semibold uppercase tracking-wide mb-2">🏷️ RFID Tag</p>
                        <p className="font-mono text-[#011f4b] text-lg font-bold">{card.rfidTag}</p>
                      </div>
                      <div>
                        <p className="text-[#6497b1] text-sm font-semibold uppercase tracking-wide mb-2">📅 Issued Date</p>
                        <p className="text-[#011f4b] font-medium">{card.issuedAt ? formatDate(card.issuedAt) : 'N/A'}</p>
                      </div>
                      {card.validity && (
                        <div className="col-span-2">
                          <p className="text-[#6497b1] text-sm font-semibold uppercase tracking-wide mb-2">⏰ Valid Until</p>
                          <p className={`font-medium ${
                            isCardExpired(card.validity) ? 'text-red-600' : 'text-[#011f4b]'
                          }`}>
                            {formatDate(card.validity)}
                            {isCardExpired(card.validity) && ' ⚠️ (Expired)'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-2">
                    <button
                      onClick={() => setShowReissueModal(true)}
                      className="w-full px-6 py-4 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-2xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center gap-3"
                    >
                      <span className="text-xl">🔄</span>
                      Request Card Renewal
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-20 h-20 bg-[#b3cde0]/30 rounded-3xl flex items-center justify-center mx-auto mb-6">
                    <span className="text-4xl">🎫</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#011f4b] mb-2">No ID Card Found</h3>
                  <p className="text-[#03396c] mb-6">You haven't been issued an ID card yet.</p>
                  <button
                    onClick={() => setShowReissueModal(true)}
                    className="px-8 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center gap-2 mx-auto"
                  >
                    <span>✨</span>
                    Request New Card
                  </button>
                </div>
              )}
            </div>

          {/* Reissue Requests Section */}
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
              <h2 className="text-xl font-bold text-[#011f4b]">My Requests</h2>
            </div>
            
            {reissueRequests.length > 0 ? (
              <div className="space-y-6">
                {reissueRequests.map((request) => (
                  <div key={request.id} className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-[#011f4b] text-lg capitalize flex items-center gap-2">
                        <span>🔄</span>
                        {request.reason} Card Request
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                        request.status === 'approved' ? 'bg-green-100 text-green-800' :
                        request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        request.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {request.status}
                      </span>
                    </div>
                    
                    {request.description && (
                      <div className="mb-4 p-4 bg-white/60 rounded-xl border border-[#b3cde0]/20">
                        <p className="text-[#03396c] italic">"{request.description}"</p>
                      </div>
                    )}
                    
                    <div className="space-y-2 text-sm">
                      <p className="text-[#6497b1] flex items-center gap-2">
                        <span>📅</span>
                        <span className="font-semibold">Submitted:</span> 
                        <span className="text-[#011f4b]">{formatDate(request.createdAt)}</span>
                      </p>
                      
                      {request.approvedAt && (
                        <p className="text-[#6497b1] flex items-center gap-2">
                          <span>{request.status === 'approved' ? '✅' : '❌'}</span>
                          <span className="font-semibold">{request.status === 'approved' ? 'Approved:' : 'Rejected:'}</span>
                          <span className="text-[#011f4b]">{formatDate(request.approvedAt)}</span>
                        </p>
                      )}
                      
                      {request.rejectedReason && (
                        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl">
                          <p className="text-red-800 font-semibold text-xs mb-1">REJECTION REASON:</p>
                          <p className="text-red-700 text-sm">{request.rejectedReason}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-[#b3cde0]/30 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <span className="text-4xl">📋</span>
                </div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">No Requests</h3>
                <p className="text-[#03396c]">You haven't submitted any card requests yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8 hover:transform hover:scale-105 transition-all duration-200">
            <div className="flex items-center justify-between mb-6">
              <div className="w-14 h-14 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-2xl flex items-center justify-center">
                <span className="text-white text-2xl">💳</span>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-[#011f4b] mb-1">
                  {card ? (
                    <span className={card.status === 'active' ? 'text-green-600' : 'text-red-600'}>
                      {card.status.charAt(0).toUpperCase() + card.status.slice(1)}
                    </span>
                  ) : (
                    <span className="text-gray-500">Not Issued</span>
                  )}
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#011f4b] mb-1">Card Status</h3>
              <p className="text-[#03396c] text-sm">Current card status</p>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8 hover:transform hover:scale-105 transition-all duration-200">
            <div className="flex items-center justify-between mb-6">
              <div className="w-14 h-14 bg-gradient-to-r from-[#f59e0b] to-[#f97316] rounded-2xl flex items-center justify-center">
                <span className="text-white text-2xl">⏳</span>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-[#011f4b] mb-1">
                  {reissueRequests.filter(r => r.status === 'pending').length}
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#011f4b] mb-1">Pending Requests</h3>
              <p className="text-[#03396c] text-sm">Awaiting approval</p>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8 hover:transform hover:scale-105 transition-all duration-200">
            <div className="flex items-center justify-between mb-6">
              <div className="w-14 h-14 bg-gradient-to-r from-[#10b981] to-[#059669] rounded-2xl flex items-center justify-center">
                <span className="text-white text-2xl">📋</span>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-[#011f4b] mb-1">
                  {reissueRequests.length}
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#011f4b] mb-1">Total Requests</h3>
              <p className="text-[#03396c] text-sm">All time requests</p>
            </div>
          </div>
        </div>
      </div>

      {/* Card Renewal Modal */}
      <CardRenewalModal
        isOpen={showReissueModal}
        onClose={() => setShowReissueModal(false)}
        onSubmit={handleReissueRequest}
      />
    </div>
  );
}