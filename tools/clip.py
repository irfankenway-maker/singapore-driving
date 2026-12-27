import json,sys,os
# clip a one-feature-per-line-ish GeoJSON to the Woodlands box without loading more than needed
name=sys.argv[1]; box=(103.7635,1.4235,103.8075,1.4475)
d=json.load(open(f'raw/lta/geo/{name}.geojson'))
def first(c):
    while isinstance(c[0],(list,tuple)): c=c[0]
    return c
def anyin(c):
    if isinstance(c[0],(list,tuple)): return any(anyin(x) for x in c)
    return box[0]<=c[0]<=box[2] and box[1]<=c[1]<=box[3]
out=[f for f in d['features'] if f.get('geometry') and f['geometry'].get('coordinates') and anyin(f['geometry']['coordinates'])]
json.dump({'type':'FeatureCollection','features':out},open(f'raw/clip2/{name}.json','w'))
print(name,len(d['features']),'->',len(out),d.get('crs'),out[0]['geometry']['type'] if out else None,json.dumps(out[0]['properties'])[:420] if out else None)
