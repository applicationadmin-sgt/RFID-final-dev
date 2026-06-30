import UserManagement from '../../../components/dashboard/UserManagement';

export default function UserManagementPage() {
  return (
    <div className="p-6">
      {/* <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="text-blue-800 font-medium">Debug Info</h3>
        <p className="text-blue-600 text-sm">If you can see this page, the routing is working correctly.</p>
        <p className="text-blue-600 text-sm">Check the browser console for role debugging information.</p>
      </div> */}
      <UserManagement />
    </div>
  );
}