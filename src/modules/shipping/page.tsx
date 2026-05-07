/**
 * Dispatch Center — Xuất kho & Giao hàng
 * ───────────────────────────────────────
 * Orchestrates left panel (order list) and right panel (detail view).
 * All business logic lives in useDispatchPage hook.
 */

import React from 'react';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { UserProfile } from '../../types/user.types';
import { useDispatchPage } from './hooks/useDispatchPage';

import DispatchOrderList from './components/DispatchOrderList';
import DispatchDetailView from './components/DispatchDetailView';
import ShippingInvoice from './components/ShippingInvoice';
import PickingSlipPreview from './components/PickingSlipPreview';

interface DispatchPageProps { profile: UserProfile; }

export default function DispatchPage({ profile }: DispatchPageProps) {
  const d = useDispatchPage();

  if (d.loading) return <LoadingSpinner />;

  return (
    <div className="flex h-[calc(100vh-100px)] gap-6 -m-2">
      {/* Left: Order list + KPIs */}
      <DispatchOrderList
        orders={d.orders}
        filteredOrders={d.filteredOrders}
        kpis={d.kpis}
        searchTerm={d.searchTerm}
        setSearchTerm={d.setSearchTerm}
        viewFilter={d.viewFilter}
        setViewFilter={d.setViewFilter}
        selectedOrderId={d.selectedOrderId}
        setSelectedOrderId={d.setSelectedOrderId}
      />

      {/* Right: Detail view */}
      {d.selectedOrderId && (
        <DispatchDetailView
          selectedOrder={d.selectedOrder}
          trackingData={d.trackingData}
          detailLoading={d.detailLoading}
          drivers={d.drivers}
          hasProofs={d.hasProofs}
          downloadingProofs={d.downloadingProofs}
          driverName={d.driverName} setDriverName={d.setDriverName}
          vehicle={d.vehicle} setVehicle={d.setVehicle}
          deadline={d.deadline} setDeadline={d.setDeadline}
          assignLoading={d.assignLoading}
          setDriverId={d.setDriverId}
          onClose={() => d.setSelectedOrderId(null)}
          onOpenInvoice={d.openInvoice}
          onOpenPickingSlip={d.openPickingSlip}
          onAssignDriver={d.handleAssignDriver}
          onCompleteDelivery={d.handleCompleteDelivery}
          onFailDelivery={d.handleFailDelivery}
          onUpdateStatus={d.handleUpdateStatus}
          onDownloadProofs={d.handleDownloadProofs}
          onProofsChange={d.setHasProofs}
        />
      )}

      {/* Modals */}
      <ShippingInvoice isOpen={d.invoiceOpen} onClose={() => d.setInvoiceOpen(false)} orderId={d.invoiceOrderId} orderCode={d.invoiceOrderCode} />
      <PickingSlipPreview isOpen={d.pickingSlipOpen} onClose={() => d.setPickingSlipOpen(false)} shippingId={d.pickingSlipShippingId} shippingCode={d.pickingSlipShippingCode} />
    </div>
  );
}
