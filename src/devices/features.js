// External ids of the Classroom device, in their own module so the device and
// the sync can both use them without importing each other.

export const DEVICE_TYPE = 'classroom-account';
// One Google account = one device. The platform gives no id before the sync,
// and the integration serves a single account, so the id is fixed and stable.
export const PLATFORM_DEVICE_ID = 'student';

const FEATURE = { PENDING: 'pending', DUE_SOON: 'due-soon', OVERDUE: 'overdue' };

export function classroomFeatureIds(gladys) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  return {
    device: ids.device,
    pending: ids.feature(FEATURE.PENDING),
    dueSoon: ids.feature(FEATURE.DUE_SOON),
    overdue: ids.feature(FEATURE.OVERDUE),
  };
}
