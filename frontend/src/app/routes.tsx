import { createHashRouter, Navigate } from "react-router";
import { RootLayout } from "./RootLayout";

export const router = createHashRouter([
  { path: "/", element: <Navigate replace to="/en" /> },
  {
    path: "/:locale",
    Component: RootLayout,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import("./pages")).HomePage }),
      },
      // Static paths come before :city so that city isn't matched against them.
      {
        path: "campuses",
        lazy: async () => ({ Component: (await import("./CommunityPages")).CampusesPage }),
      },
      {
        path: "partners",
        lazy: async () => ({ Component: (await import("./CommunityPages")).PartnersPage }),
      },
      {
        path: "toolkit",
        lazy: async () => ({ Component: (await import("./programs/ToolkitPage")).ToolkitPage }),
      },
      {
        path: "join",
        lazy: async () => ({ Component: (await import("./programs/JoinPage")).JoinPage }),
      },
      {
        path: "points",
        lazy: async () => ({ Component: (await import("./programs/PointsPage")).PointsPage }),
      },
      {
        path: ":city",
        lazy: async () => ({ Component: (await import("./pages")).OverviewPage }),
      },
      {
        path: ":city/map",
        lazy: async () => ({ Component: (await import("./pages")).MapPage }),
      },
      {
        path: ":city/records",
        lazy: async () => ({ Component: (await import("./pages")).RecordsPage }),
      },
      {
        path: ":city/records/agency/:agencySlug",
        lazy: async () => ({ Component: (await import("./pages")).AgencyProfilePage }),
      },
      {
        path: ":city/records/search/:searchId",
        lazy: async () => ({ Component: (await import("./pages")).SearchRecordPage }),
      },
      {
        path: ":city/action",
        lazy: async () => ({ Component: (await import("./pages")).ActionPage }),
      },
      {
        path: ":city/action/proposal/:proposalId",
        lazy: async () => ({ Component: (await import("./pages")).ProposalPage }),
      },
      {
        path: "*",
        lazy: async () => ({ Component: (await import("./pages")).NotFoundPage }),
      },
    ],
  },
  { path: "*", element: <Navigate replace to="/en" /> },
]);
