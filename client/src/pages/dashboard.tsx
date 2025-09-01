import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { FileUpload } from "@/components/ui/file-upload";
import { ProcessingStatus } from "@/components/ui/processing-status";
import { ForecastChart } from "@/components/charts/forecast-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/lib/websocket";
import { apiRequest } from "@/lib/queryClient";
import { CheckCircle, AlertTriangle, TrendingUp, Download, Filter } from "lucide-react";
import type { Forecast, ValidationIssue } from "@shared/schema";

interface InventoryAnalysis {
  stagnantItems: {
    "30-60": number;
    "60-90": number;
    "90-180": number;
    "180-365": number;
    "365+": number;
  };
  totalItems: number;
  highRiskItems: any[];
}

export default function Dashboard() {
  const [currentForecastId, setCurrentForecastId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>('idle');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // WebSocket connection for real-time updates
  const { isConnected, lastMessage } = useWebSocket();

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage);
        
        if (data.type === 'processing') {
          setProcessingStatus(data.step);
        } else if (data.type === 'processing_complete') {
          setProcessingStatus('complete');
          queryClient.invalidateQueries({ queryKey: ['/api/forecasts', data.forecastId] });
          queryClient.invalidateQueries({ queryKey: ['/api/forecasts', data.forecastId, 'issues'] });
          toast({
            title: "Processing Complete",
            description: "Forecast validation has been completed successfully.",
          });
        } else if (data.type === 'processing_error') {
          setProcessingStatus('error');
          toast({
            title: "Processing Error",
            description: data.error || "An error occurred during processing.",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage, queryClient, toast]);

  // Get inventory analysis
  const { data: inventoryAnalysis } = useQuery<InventoryAnalysis>({
    queryKey: ['/api/inventory/analysis'],
  });

  // Get current forecast data
  const { data: currentForecast } = useQuery<Forecast>({
    queryKey: ['/api/forecasts', currentForecastId],
    enabled: !!currentForecastId,
  });

  // Get validation issues
  const { data: validationIssues } = useQuery<ValidationIssue[]>({
    queryKey: ['/api/forecasts', currentForecastId, 'issues'],
    enabled: !!currentForecastId,
  });

  // File upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await apiRequest("POST", "/api/forecasts/upload", formData);
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentForecastId(data.forecastId);
      setProcessingStatus('uploading');
      toast({
        title: "Upload Started",
        description: "Your forecast file is being processed.",
      });
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Failed to upload forecast file. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Download report mutation
  const downloadReportMutation = useMutation({
    mutationFn: async (forecastId: string) => {
      const response = await fetch(`/api/forecasts/${forecastId}/download-report`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Download failed');
      return response.blob();
    },
    onSuccess: (blob, forecastId) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `validation-report-${forecastId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download Complete",
        description: "Validation report has been downloaded.",
      });
    },
  });

  const handleFileUpload = (file: File) => {
    uploadMutation.mutate(file);
  };

  const handleDownloadReport = () => {
    if (currentForecastId) {
      downloadReportMutation.mutate(currentForecastId);
    }
  };

  const handleDownloadSample = async () => {
    try {
      const response = await fetch('/api/download/sample-forecast');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sample-forecast.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download sample file.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="flex">
        <Sidebar onDownloadSample={handleDownloadSample} />
        
        <main className="flex-1 p-6 overflow-auto">
          {/* Upload Section */}
          <div className="mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">Forecast Upload & Validation</CardTitle>
                <CardDescription>
                  Upload your forecast data for comprehensive validation and analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FileUpload
                  onFileSelect={handleFileUpload}
                  isUploading={uploadMutation.isPending}
                  data-testid="file-upload-zone"
                />
                
                {processingStatus !== 'idle' && (
                  <div className="mt-6">
                    <ProcessingStatus 
                      status={processingStatus}
                      data-testid="processing-status"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
            {/* Validation Summary Card */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-semibold">Validation Summary</CardTitle>
                <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-accent" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Confidence Score</span>
                    <span className="text-lg font-bold text-accent" data-testid="text-confidence-score">
                      {currentForecast?.confidenceScore ? `${currentForecast.confidenceScore}%` : '--'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Issues Found</span>
                    <span className="text-lg font-bold text-destructive" data-testid="text-issues-count">
                      {currentForecast?.issuesCount || '--'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Items Validated</span>
                    <span className="text-lg font-bold text-foreground" data-testid="text-items-validated">
                      {currentForecast?.itemsValidated ? currentForecast.itemsValidated.toLocaleString() : '--'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Forecast vs Actual Chart */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-lg font-semibold">Forecast vs Actual Sales</CardTitle>
                <select className="text-sm border border-border rounded-md px-3 py-1" data-testid="select-time-period">
                  <option>Last 12 Months</option>
                  <option>Last 6 Months</option>
                  <option>YTD</option>
                </select>
              </CardHeader>
              <CardContent>
                <ForecastChart />
              </CardContent>
            </Card>
          </div>

          {/* Validation Results */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
            {/* Inventory Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Distributor Inventory Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Stagnant Inventory Items</span>
                      <Badge variant="destructive" data-testid="badge-stagnant-status">Critical</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Items with high stock but low movement
                    </p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">90-180 days:</span>
                        <span className="font-medium text-foreground ml-2" data-testid="text-stagnant-medium">
                          {inventoryAnalysis?.stagnantItems?.["90-180"] || 0} items
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">180+ days:</span>
                        <span className="font-medium text-destructive ml-2" data-testid="text-stagnant-critical">
                          {inventoryAnalysis?.stagnantItems?.["180-365"] || 0} items
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Forecast-Inventory Mismatch</span>
                      <Badge variant="secondary" className="bg-amber-100 text-amber-800" data-testid="badge-mismatch-status">Warning</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      High forecast demand with idle inventory
                    </p>
                    <div className="mt-2">
                      <span className="text-muted-foreground text-sm">Affected items:</span>
                      <span className="font-medium text-foreground ml-2" data-testid="text-mismatch-items">
                        {validationIssues?.filter(issue => issue.issueType === 'Stagnant Inventory').length || 0} items
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* AI Anomaly Detection */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">AI Anomaly Detection</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {validationIssues?.filter(issue => issue.severity === 'high').slice(0, 2).map((issue) => (
                    <div key={issue.id} className="border-l-4 border-destructive bg-destructive/5 p-4 rounded-r-lg">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="h-4 w-4 text-destructive mt-0.5" />
                        <div className="flex-1">
                          <h4 className="text-sm font-medium text-foreground">{issue.issueType}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{issue.description}</p>
                          <div className="mt-2">
                            <Badge variant="destructive">High Risk</Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {validationIssues?.filter(issue => issue.severity === 'medium').slice(0, 1).map((issue) => (
                    <div key={issue.id} className="border-l-4 border-amber-500 bg-amber-50 p-4 rounded-r-lg">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                        <div className="flex-1">
                          <h4 className="text-sm font-medium text-foreground">{issue.issueType}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{issue.description}</p>
                          <div className="mt-2">
                            <Badge className="bg-amber-500 text-white">Medium Risk</Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {validationIssues && validationIssues.length > 3 && (
                    <Button 
                      variant="ghost" 
                      className="w-full text-sm text-primary hover:text-primary/80"
                      data-testid="button-view-anomalies"
                    >
                      View All Anomalies ({validationIssues.length - 3} more) →
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Validation Results Table */}
          {validationIssues && validationIssues.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Detailed Validation Results</CardTitle>
                  <div className="flex items-center space-x-2">
                    <Button 
                      onClick={handleDownloadReport}
                      disabled={downloadReportMutation.isPending || !currentForecastId}
                      className="bg-accent text-accent-foreground hover:bg-accent/90"
                      data-testid="button-download-report"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download Report
                    </Button>
                    <Button variant="outline" data-testid="button-filter-results">
                      <Filter className="w-4 h-4 mr-2" />
                      Filter
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Part Number</TableHead>
                        <TableHead>Issue Type</TableHead>
                        <TableHead>Severity</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Recommendation</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {validationIssues.slice(0, 5).map((issue) => (
                        <TableRow key={issue.id} data-testid={`row-issue-${issue.id}`}>
                          <TableCell className="font-mono text-sm">{issue.partNumber}</TableCell>
                          <TableCell>{issue.issueType}</TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                issue.severity === 'high' ? 'destructive' : 
                                issue.severity === 'medium' ? 'secondary' : 'default'
                              }
                              className={
                                issue.severity === 'medium' ? 'bg-amber-100 text-amber-800' :
                                issue.severity === 'info' ? 'bg-blue-100 text-blue-800' : ''
                              }
                            >
                              {issue.severity.charAt(0).toUpperCase() + issue.severity.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">{issue.description}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {issue.recommendation || "No recommendation available"}
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-primary hover:text-primary/80"
                              data-testid={`button-view-details-${issue.id}`}
                            >
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Recommendations Panel */}
          {currentForecast && currentForecast.status === 'completed' && (
            <Card className="mt-6 bg-gradient-to-r from-primary/5 to-accent/5">
              <CardContent className="pt-6">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-foreground mb-2">AI-Powered Recommendations</h3>
                    <div className="space-y-3">
                      <Card>
                        <CardContent className="pt-4">
                          <p className="text-sm text-foreground font-medium mb-1">Overall Forecast Optimization</p>
                          <p className="text-sm text-muted-foreground">
                            Based on analysis, we recommend reviewing forecasts for items with stagnant inventory patterns
                            to optimize inventory levels and reduce carrying costs.
                          </p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4">
                          <p className="text-sm text-foreground font-medium mb-1">Inventory Rebalancing</p>
                          <p className="text-sm text-muted-foreground">
                            {validationIssues?.filter(issue => issue.issueType === 'Stagnant Inventory').length || 0} items 
                            show stagnant patterns. Consider redistributing these items to higher-velocity regions.
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                    <Button 
                      variant="ghost" 
                      className="mt-4 text-sm text-primary hover:text-primary/80"
                      data-testid="button-view-ai-analysis"
                    >
                      View Full AI Analysis Report →
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
