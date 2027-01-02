import { DeveloperInfo } from "../components/developer/DeveloperInfo";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";

const MeetDeveloper = () => {
  useTitle("About and contact");
  return (
    <Page>
      <DeveloperInfo />
    </Page>
  );
};

export default MeetDeveloper;
