import { useLocation } from 'react-router-dom';
import { usePageViewTracking } from '../hooks/useFacebookPixel';

interface PageViewTrackerProps {
    children: React.ReactNode;
}

const PageViewTracker: React.FC<PageViewTrackerProps> = ({ children }) => {
    const location = useLocation();

    // Call the hook to enable automatic page view tracking
    usePageViewTracking();

    return <>{children}</>;
};

export default PageViewTracker;
