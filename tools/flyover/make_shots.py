import json,math,base64,gzip
R=6371000
def look(c,t):
  la1,lo1,a1=c;la2,lo2,a2=t
  dn=(la2-la1)*math.pi/180*R;de=(lo2-lo1)*math.pi/180*R*math.cos(la1*math.pi/180)
  d=math.hypot(dn,de);return math.degrees(math.atan2(de,dn))%360,90+math.degrees(math.atan2(a2-a1,d))
t0=1796688000000-15*60e3;t1=t0+2*3600e3
def scene(N,K,minute):
  rows=[]
  for f,c,t in K:
    h,ti=(t[0],t[1]) if len(t)==2 else look(c,t);rows.append((f,c,h,ti))
  kf=lambda vals:[{"time":f/N,"value":v} for f,v in vals]
  lon=kf([(r[0],(r[1][1]+180)/360) for r in rows]);lat=kf([(r[0],(r[1][0]+89.9999)/179.9998) for r in rows])
  alt=kf([(r[0],(r[1][2]+500)/(65117481+500)) for r in rows]);rx=kf([(r[0],r[2]/360) for r in rows]);ry=kf([(r[0],r[3]/180) for r in rows])
  for r in rows:print(N,r[0],[round(x,4) for x in r[1]],'h',round(r[2],1),'t',round(r[3],1))
  w=minute*60e3/(t1-t0)
  return {"animationModel":{"roving":False,"logarithmic":False,"groupedPosition":True},"duration":N,"attributes":[
 {"type":"cameraGroup","inTimeline":True,"attributes":[
  {"type":"cameraPositionGroup","inTimeline":True,"attributes":[{"type":"position","inTimeline":True,"attributes":[
   {"type":"longitude","value":{"relative":lon[0]["value"]},"keyframes":lon,"inTimeline":True},
   {"type":"latitude","value":{"relative":lat[0]["value"]},"keyframes":lat,"inTimeline":True},
   {"type":"altitude","value":{"maxValueRange":65117481,"minValueRange":-500,"logarithmic":False,"relative":alt[0]["value"]},"keyframes":alt,"inTimeline":True}]}]},
  {"type":"cameraTargetEffect","attributes":[{"type":"enabled","value":{}},{"type":"poi","attributes":[{"type":"longitudePOI","value":{}},{"type":"latitudePOI","value":{}},{"type":"altitudePOI","value":{"maxValueRange":65117481,"minValueRange":-500,"logarithmic":False}}]},{"type":"influence","value":{}}]},
  {"type":"cameraRotationGroup","inTimeline":True,"attributes":[{"type":"rotationX","value":{"relative":rx[0]["value"]},"keyframes":rx,"inTimeline":True},{"type":"rotationY","value":{"relative":ry[0]["value"]},"keyframes":ry,"inTimeline":True},{"type":"rotationZ","value":{}}]},
  {"type":"cameraLensGroup","attributes":[{"type":"fov","value":{}},{"type":"exposure","value":{}},{"type":"aperture","value":{}},{"type":"minFocusLength","value":{}}]}]},
 {"type":"environmentGroup","inTimeline":True,"attributes":[{"type":"sunGroup","inTimeline":True,"attributes":[{"type":"sunVisibility","value":{}},
   {"type":"worldTime","inTimeline":True,"value":{"maxValueRange":t1,"minValueRange":t0,"relative":w},"keyframes":[{"time":0,"value":w},{"time":1,"value":w+0.0001}]}]},
  {"type":"cloudGroup","attributes":[{"type":"cloudVisibility","value":{}},{"type":"cloudopacity","value":{}},{"type":"cloudheight","value":{}},{"type":"clouddate","value":{"relative":1,"minValueRange":1796515200000,"maxValueRange":1796594400000}}]},
  {"type":"starsPlanetsGroup","attributes":[{"type":"starsEnabled","value":{}}]},{"type":"seawaterGroup","attributes":[{"type":"seawater","value":{}},{"type":"influence","value":{"relative":1}}]},{"type":"buildingsEnabled","value":{}}]}],
 "cameraExport":{"logarithmic":False,"modelVersion":2}}
SIGN=[34.1341,-118.3215,490]
SH={"A":scene(45,[[0,[37.8240,-122.4980,120],[37.8150,-122.4780,120]],[45,[37.8160,-122.4855,95],[37.8106,-122.4773,140]]],38),
 "B":scene(45,[[0,[34.1255,-118.3292,575],SIGN],[45,[34.1303,-118.3248,520],SIGN]],38),
 "C":scene(45,[[0,[33.9985,-118.4890,45],[34.0080,-118.4975,15]],[45,[34.0045,-118.4925,40],[34.0085,-118.4995,20]]],38),
 "D":scene(36,[[0,[34.0999,-118.3404,1100],[270,0]],[36,[34.0999,-118.3404,540],[270,0]]],38)}
for k,S in SH.items():
  N=S["duration"]
  data={"modelVersion":18,"settings":{"name":"Varsity CA shot "+k,"frameRate":30,"dimensions":{"width":1080,"height":1920},"duration":N,"timeFormat":"frames"},"scenes":[S],"playbackManager":{"range":{"start":0,"end":N}}}
  js=json.dumps(data);open('/tmp/es/shot%s.b64'%k,'w').write(base64.b64encode(gzip.compress(js.encode())).decode())
