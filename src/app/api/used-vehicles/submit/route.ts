import { NextRequest, NextResponse } from 'next/server';
import { createUsedVehicleSubmission } from '@/lib/usedVehicleStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const requiredFields = ['userId', 'ownerName', 'vehicleType', 'brand', 'model', 'vehicleName', 'plateNumber', 'rcNumber'];
    for (const field of requiredFields) {
      if (!body?.[field]) {
        return NextResponse.json({ success: false, message: `${field} is required` }, { status: 400 });
      }
    }

    const vehicle = createUsedVehicleSubmission({
      userId: String(body.userId),
      ownerName: String(body.ownerName),
      vehicleType: body.vehicleType === 'Bike' || body.vehicleType === 'Truck' ? body.vehicleType : 'Car',
      brand: String(body.brand),
      model: String(body.model),
      modelVariant: String(body.modelVariant || ''),
      vehicleName: String(body.vehicleName),
      plateNumber: String(body.plateNumber),
      rcNumber: String(body.rcNumber),
      drivingLicenseNumber: String(body.drivingLicenseNumber || ''),
      kilometersTraveled: Number(body.kilometersTraveled || 0),
      expectedPrice: Number(body.expectedPrice || 0),
      purchasedOn: body.purchasedOn ? String(body.purchasedOn) : '',
      rcCopyUrl: String(body.rcCopyUrl || '/uploads/used-vehicles/rc-placeholder.pdf'),
      photoUrls: Array.isArray(body.photoUrls) ? body.photoUrls : [],
      city: String(body.city || 'Chennai'),
      description: body.description ? String(body.description) : '',
      fuelType: body.fuelType ? String(body.fuelType) : '',
      transmission: body.transmission ? String(body.transmission) : '',
      tags: body.tags ? String(body.tags) : '',
      subCategory: body.subCategory ? String(body.subCategory) : '',
      exShowroomMin: body.exShowroomMin ? String(body.exShowroomMin) : '',
      exShowroomMax: body.exShowroomMax ? String(body.exShowroomMax) : '',
      onRoadEstimate: body.onRoadEstimate ? String(body.onRoadEstimate) : '',
      startingEmi: body.startingEmi ? String(body.startingEmi) : '',
      warranty: body.warranty ? String(body.warranty) : '',
      launchStatus: body.launchStatus ? String(body.launchStatus) : '',
      displacement: body.displacement ? String(body.displacement) : '',
      mileage: body.mileage ? String(body.mileage) : '',
      maxPower: body.maxPower ? String(body.maxPower) : '',
      maxTorque: body.maxTorque ? String(body.maxTorque) : '',
      seatingCapacity: body.seatingCapacity ? String(body.seatingCapacity) : '',
      bootSpace: body.bootSpace ? String(body.bootSpace) : '',
      fuelTank: body.fuelTank ? String(body.fuelTank) : '',
      topSpeed: body.topSpeed ? String(body.topSpeed) : '',
      acceleration: body.acceleration ? String(body.acceleration) : '',
      engineCode: body.engineCode ? String(body.engineCode) : '',
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Vehicle submitted for Admin & Super Admin approval.',
        vehicleId: vehicle.vehicleId,
        status: vehicle.status,
        data: vehicle,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Submission failed' }, { status: 400 });
  }
}
