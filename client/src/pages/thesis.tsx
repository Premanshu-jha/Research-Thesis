import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { FileText, Download, Loader2, CheckCircle2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ThesisMetadata, ThesisContent } from "@shared/schema";

export default function Thesis() {
  const { toast } = useToast();
  const [metadata, setMetadata] = useState<ThesisMetadata>({
    title: "Enhancing Scalability of Serverless Databases for High-Concurrency Applications",
    author: "Premanshu Jha",
    institution: "University Name",
    degree: "Master of Science in Computer Science",
    date: "September 2025",
    abstract: "",
    acknowledgments: "",
  });

  const { data: chapters, isLoading } = useQuery<ThesisContent[]>({
    queryKey: ["/api/thesis/chapters"],
  });

  const generateThesis = useMutation({
    mutationFn: () => apiRequest("POST", "/api/thesis/generate", metadata),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/thesis/chapters"] });
      toast({
        title: "Thesis Generated",
        description: "Complete thesis document is ready for review",
      });
    },
  });

  const exportThesis = useMutation({
    mutationFn: (format: string) => apiRequest("POST", "/api/thesis/export", { format }),
    onSuccess: (data: any) => {
      const blob = new Blob([data.content], { type: data.mimeType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      a.click();
      toast({
        title: "Export Complete",
        description: "Thesis document has been downloaded",
      });
    },
  });

  const chapterTitles = [
    { number: 1, title: "Introduction", sections: ["Background", "Problem Statement", "Aims and Objectives", "Significance", "Scope", "Structure"] },
    { number: 2, title: "Literature Review", sections: ["Serverless Computing", "Database Scalability", "Enhancement Strategies", "Related Work"] },
    { number: 3, title: "Research Methodology", sections: ["Research Design", "Experimental Framework", "Data Collection", "Analysis Methods"] },
    { number: 4, title: "Implementation", sections: ["System Architecture", "Enhancement Techniques", "Prototype Development", "Testing Environment"] },
    { number: 5, title: "Results and Discussion", sections: ["Baseline Performance", "Enhanced Performance", "Comparative Analysis", "Statistical Validation"] },
    { number: 6, title: "Conclusions and Recommendations", sections: ["Summary", "Key Findings", "Contributions", "Future Work"] },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Thesis Report Generator
        </h1>
        <p className="text-muted-foreground mt-2">
          Automated generation of complete academic thesis document
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Thesis Metadata</CardTitle>
            <CardDescription>Configure document information and generate report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Thesis Title</Label>
              <Input
                id="title"
                value={metadata.title}
                onChange={(e) => setMetadata({ ...metadata, title: e.target.value })}
                data-testid="input-thesis-title"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="author">Author Name</Label>
                <Input
                  id="author"
                  value={metadata.author}
                  onChange={(e) => setMetadata({ ...metadata, author: e.target.value })}
                  data-testid="input-author"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Submission Date</Label>
                <Input
                  id="date"
                  value={metadata.date}
                  onChange={(e) => setMetadata({ ...metadata, date: e.target.value })}
                  data-testid="input-date"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="institution">Institution</Label>
                <Input
                  id="institution"
                  value={metadata.institution}
                  onChange={(e) => setMetadata({ ...metadata, institution: e.target.value })}
                  data-testid="input-institution"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="degree">Degree Program</Label>
                <Input
                  id="degree"
                  value={metadata.degree}
                  onChange={(e) => setMetadata({ ...metadata, degree: e.target.value })}
                  data-testid="input-degree"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="abstract">Abstract (Optional)</Label>
              <Textarea
                id="abstract"
                value={metadata.abstract}
                onChange={(e) => setMetadata({ ...metadata, abstract: e.target.value })}
                placeholder="Brief summary of the research..."
                className="min-h-24"
                data-testid="input-abstract"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="acknowledgments">Acknowledgments (Optional)</Label>
              <Textarea
                id="acknowledgments"
                value={metadata.acknowledgments}
                onChange={(e) => setMetadata({ ...metadata, acknowledgments: e.target.value })}
                placeholder="Thank you notes..."
                className="min-h-20"
                data-testid="input-acknowledgments"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={() => generateThesis.mutate()}
                disabled={generateThesis.isPending}
                data-testid="button-generate-thesis"
                className="gap-2"
              >
                {generateThesis.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</>
                ) : (
                  <><FileText className="h-4 w-4" /> Generate Complete Thesis</>
                )}
              </Button>

              {chapters && chapters.length > 0 && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => exportThesis.mutate("pdf")}
                    disabled={exportThesis.isPending}
                    data-testid="button-export-pdf"
                    className="gap-2"
                  >
                    <Download className="h-4 w-4" /> Export PDF
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => exportThesis.mutate("docx")}
                    disabled={exportThesis.isPending}
                    data-testid="button-export-docx"
                    className="gap-2"
                  >
                    <Download className="h-4 w-4" /> Export DOCX
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Document Structure</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Front Matter</p>
                  <div className="text-xs text-muted-foreground space-y-0.5 ml-4">
                    <div>Title Page</div>
                    <div>Abstract</div>
                    <div>Table of Contents</div>
                    <div>List of Tables</div>
                    <div>List of Figures</div>
                    <div>List of Abbreviations</div>
                  </div>
                </div>

                <Separator />

                {chapterTitles.map((chapter) => (
                  <div key={chapter.number} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">
                        Chapter {chapter.number}: {chapter.title}
                      </p>
                      {chapters?.some(c => c.chapterNumber === chapter.number) && (
                        <CheckCircle2 className="h-4 w-4 text-chart-3" />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground space-y-0.5 ml-4">
                      {chapter.sections.map((section) => (
                        <div key={section}>{section}</div>
                      ))}
                    </div>
                  </div>
                ))}

                <Separator />

                <div className="space-y-1">
                  <p className="text-sm font-medium">Back Matter</p>
                  <div className="text-xs text-muted-foreground space-y-0.5 ml-4">
                    <div>References</div>
                    <div>Appendices</div>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generated Content Preview</CardTitle>
          <CardDescription>Review generated thesis chapters</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : chapters && chapters.length > 0 ? (
            <ScrollArea className="h-[600px] w-full">
              <div className="space-y-8 pr-4 font-serif">
                {chapters.map((chapter) => (
                  <div key={chapter.id} className="space-y-4">
                    <div>
                      <Badge variant="outline" className="mb-2">
                        Chapter {chapter.chapterNumber}
                      </Badge>
                      <h2 className="text-2xl font-bold text-foreground">
                        {chapter.chapterTitle}
                      </h2>
                    </div>
                    <div 
                      className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-li:text-foreground"
                      dangerouslySetInnerHTML={{ __html: chapter.content }}
                      data-testid={`text-chapter-${chapter.chapterNumber}`}
                    />
                    {chapter.chapterNumber < chapters.length && (
                      <Separator className="my-8" />
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mb-4" />
              <p className="text-sm">No thesis content generated yet</p>
              <p className="text-xs mt-2">Click "Generate Complete Thesis" to create the document</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
