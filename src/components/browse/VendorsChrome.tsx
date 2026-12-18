"use client";

import { useState, type ReactNode } from "react";
import { EnquiryDrawer } from "@/components/browse/EnquiryDrawer";
import { ShortlistDrawer } from "@/components/browse/ShortlistDrawer";
import { EnquiryContext, type EnquiryTarget } from "@/components/browse/enquiry-context";
import type { InquirySource } from "@/data/types";

interface Props {
  children: ReactNode;
}

/**
 * Client wrapper that provides the enquiry drawer context and mounts the
 * shortlist tray. Wraps the server-rendered VendorBrowse output.
 */
export function VendorsChrome({ children }: Props) {
  const [enquiryTargets, setEnquiryTargets] = useState<EnquiryTarget[]>([]);
  const [enquirySource, setEnquirySource] = useState<InquirySource>("listing");

  function openEnquiry(targets: EnquiryTarget | EnquiryTarget[], source: InquirySource = "listing") {
    setEnquiryTargets(Array.isArray(targets) ? targets : [targets]);
    setEnquirySource(source);
  }

  function closeEnquiry() {
    setEnquiryTargets([]);
  }

  return (
    <EnquiryContext.Provider value={{ openEnquiry }}>
      {children}
      <ShortlistDrawer onEnquireAll={(targets) => openEnquiry(targets, "shortlist")} />
      <EnquiryDrawer targets={enquiryTargets} source={enquirySource} onClose={closeEnquiry} />
    </EnquiryContext.Provider>
  );
}
