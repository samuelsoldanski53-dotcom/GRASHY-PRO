import React, { useState, useEffect } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { BrandingConfig } from '@/src/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Upload, Type, Palette, Trash2 } from 'lucide-react';
import { storage } from '@/src/lib/localStorage';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const SettingsPage: React.FC = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<BrandingConfig>({
    userId: '',
    headerText: 'GRASHY PRO',
    footerText: 'Thank you for your business!',
    accentColor: '#FF5349',
    secondaryColor: '#2D3436',
    theme: 'modern',
    fontFamily: 'Inter',
    typography: {
      companyName: { family: 'Inter', size: 16 },
      address: { family: 'Inter', size: 10 },
      documentTitle: { family: 'Inter', size: 24 },
      itemDetails: { family: 'Inter', size: 10 },
      totals: { family: 'Inter', size: 12 },
      footer: { family: 'Inter', size: 9 },
    },
    letterhead: {
      companyName: '',
      address: '',
      phone: '',
      email: '',
      tagline: '',
      website: '',
      logoUrl: '/input_file_1.png',
    }
  });

  useEffect(() => {
    if (!profile) return;
    
    const fetchConfig = async () => {
      const savedConfig = storage.getBranding(profile.uid);
      if (savedConfig) {
        setConfig({
          ...savedConfig,
          letterhead: savedConfig.letterhead || {
            companyName: '',
            address: '',
            phone: '',
            email: '',
            tagline: '',
            website: '',
            logoUrl: '/input_file_1.png',
          }
        });
      } else {
        setConfig(prev => ({ ...prev, userId: profile.uid }));
      }
    };

    fetchConfig();
  }, [profile]);

  const handleSave = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      storage.saveBranding(config);
      alert('Settings saved successfully!');
    } catch (error) {
      console.error("Error saving branding:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setConfig({
          ...config,
          logoBase64: base64,
          letterhead: {
            ...(config.letterhead || {
              companyName: '',
              address: '',
              phone: '',
              email: '',
              tagline: '',
              website: '',
            }),
            logoUrl: base64
          }
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    setConfig({
      ...config,
      logoBase64: undefined,
      letterhead: {
        ...(config.letterhead || {
          companyName: '',
          address: '',
          phone: '',
          email: '',
          tagline: '',
          website: '',
        }),
        logoUrl: ''
      }
    });
  };

  const updateTypography = (element: keyof NonNullable<BrandingConfig['typography']>, field: 'family' | 'size', value: string | number) => {
    const currentTypo = config.typography || {};
    const elementConfig = currentTypo[element] || { family: config.fontFamily, size: 10 };
    
    setConfig({
      ...config,
      typography: {
        ...currentTypo,
        [element]: {
          ...elementConfig,
          [field]: value
        }
      }
    });
  };

  const updateLetterhead = (field: keyof NonNullable<BrandingConfig['letterhead']>, value: string) => {
    setConfig({
      ...config,
      letterhead: {
        ...(config.letterhead || {
          companyName: '',
          address: '',
          phone: '',
          email: '',
          tagline: '',
          website: '',
        }),
        [field]: value
      }
    });
  };

  return (
    <div className="space-y-6 md:space-y-8 pb-20">
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        <div className="lg:col-span-2 space-y-6 md:space-y-8">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl">Professional Letterhead Editor</CardTitle>
              <CardDescription>This information will appear at the top of your invoices and quotations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center p-4 bg-muted/30 rounded-lg border border-dashed">
                <div className="w-24 h-24 bg-background rounded-lg border flex items-center justify-center overflow-hidden relative group">
                  {config.letterhead?.logoUrl ? (
                    <>
                      <img src={config.letterhead.logoUrl} alt="Logo" className="w-full h-full object-contain p-2" />
                      <button 
                        onClick={removeLogo}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </>
                  ) : (
                    <Upload className="w-8 h-8 text-muted-foreground opacity-20" />
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Company Logo</Label>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="relative">
                      <Upload className="w-4 h-4 mr-2" /> Choose File
                      <input 
                        type="file" 
                        className="absolute inset-0 opacity-0 cursor-pointer" 
                        accept="image/*"
                        onChange={handleLogoUpload}
                      />
                    </Button>
                    <Input 
                      className="h-9 text-xs" 
                      placeholder="Or paste URL..." 
                      value={config.letterhead?.logoUrl?.startsWith('data:') ? '' : config.letterhead?.logoUrl}
                      onChange={e => updateLetterhead('logoUrl', e.target.value)}
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">Recommended size: 200x200px. Supports PNG, JPG, SVG.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                <Label>Company Name</Label>
                <Input 
                  value={config.letterhead?.companyName}
                  onChange={e => updateLetterhead('companyName', e.target.value)}
                  placeholder="e.g. Grashy Pro Solutions"
                />
              </div>
              <div className="space-y-2">
                <Label>Tagline / Slogan</Label>
                <Input 
                  value={config.letterhead?.tagline}
                  onChange={e => updateLetterhead('tagline', e.target.value)}
                  placeholder="e.g. Quality you can trust"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Business Address</Label>
                <Input 
                  value={config.letterhead?.address}
                  onChange={e => updateLetterhead('address', e.target.value)}
                  placeholder="e.g. 123 Business St, Nairobi, Kenya"
                />
              </div>
              <div className="space-y-2">
                <Label>Contact Phone</Label>
                <Input 
                  value={config.letterhead?.phone}
                  onChange={e => updateLetterhead('phone', e.target.value)}
                  placeholder="e.g. +254 700 000 000"
                />
              </div>
              <div className="space-y-2">
                <Label>Business Email</Label>
                <Input 
                  value={config.letterhead?.email}
                  onChange={e => updateLetterhead('email', e.target.value)}
                  placeholder="e.g. hello@grashypro.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Website (Optional)</Label>
                <Input 
                  value={config.letterhead?.website}
                  onChange={e => updateLetterhead('website', e.target.value)}
                  placeholder="e.g. www.grashypro.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Logo URL (Optional)</Label>
                <Input 
                  value={config.letterhead?.logoUrl}
                  onChange={e => updateLetterhead('logoUrl', e.target.value)}
                  placeholder="https://example.com/logo.png"
                />
              </div>
            </div>
          </CardContent>
        </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl">Branding & Identity</CardTitle>
              <CardDescription>Customize how your invoices look to clients.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Primary Color</Label>
                  <div className="flex gap-2">
                    <Input 
                      type="color" 
                      className="w-12 h-10 p-1 shrink-0" 
                      value={config.accentColor}
                      onChange={(e) => setConfig({...config, accentColor: e.target.value})}
                    />
                    <Input 
                      value={config.accentColor}
                      onChange={(e) => setConfig({...config, accentColor: e.target.value})}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Secondary Color</Label>
                  <div className="flex gap-2">
                    <Input 
                      type="color" 
                      className="w-12 h-10 p-1 shrink-0" 
                      value={config.secondaryColor || '#2D3436'}
                      onChange={(e) => setConfig({...config, secondaryColor: e.target.value})}
                    />
                    <Input 
                      value={config.secondaryColor || '#2D3436'}
                      onChange={(e) => setConfig({...config, secondaryColor: e.target.value})}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Default Footer / Payment Terms</Label>
                <textarea 
                  className="w-full min-h-[100px] p-3 rounded-md border bg-transparent text-sm focus:ring-1 focus:ring-primary outline-none"
                  value={config.footerText}
                  onChange={(e) => setConfig({...config, footerText: e.target.value})}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-xl">Typography</CardTitle>
                <CardDescription>Custom font settings for different document parts.</CardDescription>
              </div>
              <Type className="w-5 h-5 text-muted-foreground opacity-50" />
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="company">
                <TabsList className="grid grid-cols-3 mb-4">
                  <TabsTrigger value="company">Headings</TabsTrigger>
                  <TabsTrigger value="content">Content</TabsTrigger>
                  <TabsTrigger value="footer">Footer</TabsTrigger>
                </TabsList>
                
                <TabsContent value="company" className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border rounded-lg">
                    <div className="space-y-2">
                      <Label>Company Name Font Size</Label>
                      <Input 
                        type="number" 
                        value={config.typography?.companyName?.size} 
                        onChange={e => updateTypography('companyName', 'size', parseInt(e.target.value) || 12)} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Doc Title Font Size</Label>
                      <Input 
                        type="number" 
                        value={config.typography?.documentTitle?.size} 
                        onChange={e => updateTypography('documentTitle', 'size', parseInt(e.target.value) || 12)} 
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="content" className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border rounded-lg">
                    <div className="space-y-2">
                      <Label>Address Font Size</Label>
                      <Input 
                        type="number" 
                        value={config.typography?.address?.size} 
                        onChange={e => updateTypography('address', 'size', parseInt(e.target.value) || 10)} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Item Details Size</Label>
                      <Input 
                        type="number" 
                        value={config.typography?.itemDetails?.size} 
                        onChange={e => updateTypography('itemDetails', 'size', parseInt(e.target.value) || 10)} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Totals Font Size</Label>
                      <Input 
                        type="number" 
                        value={config.typography?.totals?.size} 
                        onChange={e => updateTypography('totals', 'size', parseInt(e.target.value) || 12)} 
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="footer" className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border rounded-lg">
                    <div className="space-y-2">
                      <Label>Footer Font Size</Label>
                      <Input 
                        type="number" 
                        value={config.typography?.footer?.size} 
                        onChange={e => updateTypography('footer', 'size', parseInt(e.target.value) || 9)} 
                      />
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 md:space-y-8">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl">Template Settings</CardTitle>
              <CardDescription>Choose your preferred design style.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Theme</Label>
                <Select 
                  value={config.theme} 
                  onValueChange={(v) => setConfig({...config, theme: v as any})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minimal">Minimal</SelectItem>
                    <SelectItem value="modern">Modern</SelectItem>
                    <SelectItem value="bold">Bold</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Font Family</Label>
                <Select 
                  value={config.fontFamily} 
                  onValueChange={(v) => setConfig({...config, fontFamily: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Inter">Inter (Sans)</SelectItem>
                    <SelectItem value="Geist">Geist (Modern)</SelectItem>
                    <SelectItem value="Roboto">Roboto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="pt-4">
                <Button className="w-full gap-2" onClick={handleSave} disabled={loading}>
                  <Save className="w-4 h-4" /> {loading ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20 shadow-sm">
            <CardHeader>
              <CardTitle className="text-primary text-lg">Letterhead Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div 
                className={`p-0 bg-white border rounded shadow-sm text-black overflow-hidden transition-all duration-300 ${config.theme === 'minimal' ? 'border-dashed' : ''}`}
                style={{ fontFamily: config.fontFamily }}
              >
                {/* Header Section */}
                <div 
                  className={`p-4 flex relative transition-all duration-500 ${config.theme === 'bold' ? 'text-white' : 'text-black'}`}
                  style={{ 
                    backgroundColor: config.theme === 'bold' ? config.accentColor : 'transparent',
                    borderLeft: config.theme === 'modern' ? `6px solid ${config.accentColor}` : 'none'
                  }}
                >
                  <div className={`flex flex-col sm:flex-row justify-between items-start w-full gap-2 ${config.theme === 'minimal' ? 'items-center text-center' : ''}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      {config.letterhead?.logoUrl && (
                        <img 
                          src={config.letterhead.logoUrl} 
                          className="w-8 h-8 md:w-10 md:h-10 object-contain rounded" 
                          alt="Logo Preview" 
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm md:text-base truncate">{config.letterhead?.companyName || 'Your Company'}</h3>
                        <p className={`text-[8px] md:text-[10px] truncate ${config.theme === 'bold' ? 'opacity-90' : 'text-muted-foreground'}`}>{config.letterhead?.tagline || 'Your Slogan Here'}</p>
                      </div>
                    </div>
                    
                    <div className={`text-[8px] md:text-[10px] space-y-0.5 ${config.theme === 'minimal' ? 'text-center' : 'text-left sm:text-right'}`}>
                      {config.theme === 'minimal' ? (
                        <p className="opacity-70">
                          {[config.letterhead?.address, config.letterhead?.phone, config.letterhead?.email].filter(Boolean).join(' | ')}
                        </p>
                      ) : (
                        <>
                          <p className="truncate">{config.letterhead?.address}</p>
                          <p className="truncate">{config.letterhead?.phone}</p>
                          <p className="truncate">{config.letterhead?.email}</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-4">
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-[10px] font-bold" style={{ color: config.theme === 'minimal' ? 'black' : config.accentColor }}>DOCUMENT</span>
                    <span className="text-[10px] text-muted-foreground">#12345</span>
                  </div>

                  <div className="h-20 bg-muted/20 rounded flex items-center justify-center text-[8px] md:text-[10px] text-muted-foreground italic">
                    Invoice Items & Table Section
                  </div>

                  {/* Footer style summary */}
                  <div className="flex justify-end pt-4">
                    <div className={`w-32 p-2 rounded ${config.theme !== 'minimal' ? 'bg-muted/30' : 'border-t'}`}>
                      <div className="flex justify-between text-[10px] font-bold">
                        <span>TOTAL</span>
                        <span style={{ color: config.theme === 'minimal' ? 'black' : config.accentColor }}>$500.00</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-center text-muted-foreground italic">
                This is a conceptual preview. The final PDF will be optimized for printing.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
