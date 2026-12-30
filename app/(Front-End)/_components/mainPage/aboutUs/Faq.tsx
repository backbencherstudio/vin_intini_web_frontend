"use client";

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { useGetAboutUsQuery } from "@/feature/slice/aboutUs/aboutUs";


export default function FAQ() {
    const { data, error, isLoading } = useGetAboutUsQuery({});
    const item = data?.data.faqs || [];

    if (item.length === 0) return null;

    return (
        <div className="w-full bg-[#F3F9FC] py-12 sm:py-16 lg:py-24">
            <div className="container">
                {/* Header */}
                <div className="text-center mb-12">
                    <p className="text-primaryColor text-xl font-semibold leading-5 ">FAQ&apos;s</p>
                    <h2 className="text-center text-black text-3xl md:text-4xl lg:text-5xl font-semibold leading-[130%] mt-4">
                        Frequently Asking Questions
                    </h2>
                </div>

                {/* FAQ Accordion */}
                <Accordion type="single" collapsible defaultValue={`item-${item[0].question}`} className="space-y-3">
                    {item.map((faq, index) => (
                        <AccordionItem
                            key={faq.question}
                            value={`item-${faq.question}`}
                            className="overflow-hidden rounded-lg border border-[#E9EDF2] bg-white data-[state=open]:bg-[#ECEFF3]"
                        >
                            <AccordionTrigger className="px-4 md:px-8 py-4 text-left hover:no-underline text-[20px] font-semibold leading-[130%] tracking-[0.1px] text-[#1D1F2C]">
                                {index + 1}. {faq.question}
                            </AccordionTrigger>
                            <AccordionContent className="px-4 md:px-8 pb-6 text-[16px] leading-6 text-[#777980]">
                                {faq.answer}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </div>
        </div>
    );
}
