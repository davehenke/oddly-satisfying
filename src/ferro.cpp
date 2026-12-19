// CPU macro lens for the ferrofluid scene. All distances in camera world units.
#include "optics.h"
constexpr int grid = 640;
constexpr float pitch = 10.f/grid;
float height[grid][grid];
struct Plane { Vec normal; float offset; };
std::vector<Plane> facets;
Vec key, fill, ambient;
float tip, clockTime, strength, freq, spin, impact, releaseTime;
int sides;
bool sphere = false;

void crystal() {
    // Clip a convex cut stone against two crowns and a narrow beveled girdle.
    for (int i=0; i<sides; ++i) {
        float a = tau*i/sides + spin;
        Vec normal{std::cos(a), 0, std::sin(a)};
        facets.push_back({normal, 0.605f});
        facets.push_back({(normal+Vec{0,-0.68f,0}).unit(), 0});
        facets.push_back({(normal+Vec{0,0.45f,0}).unit(), 0});
        const float b = a + tau*0.5f/sides;
        facets.push_back({Vec{std::cos(b),-1.2f,std::sin(b)}.unit(),0});
        facets.push_back({Vec{std::cos(b),0.93f,std::sin(b)}.unit(),0});
    }
    // The plane positions are measured from the lower tip.
    for (auto& f : facets) {
        const float ny = f.normal.y;
        const float radial = std::sqrt(1-ny*ny);
        if (ny < -0.7f) f.offset = 0.635f*radial + ny*0.84f;
        else if (ny < 0) f.offset = 0.009f;
        else if (ny > 0.6f) f.offset = 0.61f*radial + ny*1.13f;
        else if (ny > 0) f.offset = 0.605f*radial + ny*0.97f;
    }
    facets.push_back({{0,1,0},1.56f});
    facets.push_back({{0,-1,0},0});
}

float surface(float x, float z) {
    float r = std::sqrt(x*x+z*z);
    float t = clockTime;
    const float phase = t-impact;
    float wave = phase - r*0.39f;
    float ripples = 0.066f*std::sin(wave*24)*std::exp(-square(wave*2.1f));
    ripples += 0.022f*std::sin(14*r-6*t)/(1+r);
    const float angle = 0.36f*spin + 0.38f*std::sin(1.3f*t-r);
    const float u = (x*std::cos(angle)+z*std::sin(angle))*freq;
    const float v = (z*std::cos(angle)-x*std::sin(angle))*freq*0.8660254f;
    // Three interacting standing waves produce a hexagonal Rosensweig pattern.
    float field = (std::cos(u)+2*std::cos(0.5f*u)*std::cos(v)+1.5f)/4.5f;
    if (sides == 0) {
        // A rotating interference field seen from directly above.
        const float azimuth = std::atan2(z,x);
        float petals = std::cos(std::round(freq)*azimuth+spin*2+3*r);
        field = 0.5f+0.5f*std::cos(r*freq+phase*3+1.9f*petals*smooth(r*2));
    } else if (sides == 1) {
        field = 0.5f+0.5f*std::sin(u+std::cos(v*0.43f+t)*2.8f);
    } else if (sphere) {
        field = 0.5f+0.5f*std::sin(r*freq-5*t+std::cos(u*0.33f)*std::sin(v*0.33f));
    }
    float peaks = field*field/(1.36f-field)*0.29f;
    float drive = smooth((phase-r*0.32f+0.2f)*1.75f)*smooth((releaseTime-t)*1.8f);
    float ring = 1.08f + 0.85f*std::cos(phase*1.64f);
    float flux = std::exp(-square((r-ring)*1.06f));
    float lift = 0.5f*std::exp(-square(r*2.9f))*smooth((t-impact-0.15f)*1.6f)
        *smooth((releaseTime-t)*2.f);
    float after = t-releaseTime-r*0.38f;
    float recoil = 0.11f*std::sin(20*after)*std::exp(-square(after*1.6f));
    return ripples+recoil+lift + drive*strength*(0.12f+flux)*(peaks+0.05f)
        + 0.008f*std::sin(7*x+t)*std::cos(5*z-2*t);
}

float sample(float x, float z) {
    float u = std::clamp(x/pitch+grid/2, 0.f, grid-1.01f);
    float v = std::clamp(z/pitch+grid/2, 0.f, grid-1.01f);
    int i=int(u), j=int(v);
    u -= i; v -= j;
    return (1-v)*((1-u)*height[j][i]+u*height[j][i+1])
          + v*((1-u)*height[j+1][i]+u*height[j+1][i+1]);
}

Vec lights(Vec d) {
    float horizon = std::exp(-square(12*d.y));
    float panel = smooth((d.y+0.01f)*32)*smooth((0.48f-d.y)*8);
    float strip = std::exp(-square((d.y-0.29f+0.18f*d.x)*45));
    float top = smooth((d.y-0.72f)*6)*smooth((0.22f-d.x)*4);
    float rim = std::exp(-square((d.x-0.75f)*30))*smooth(5*d.y);
    return ambient*(0.042f+0.14f*horizon)
        + key*((panel*1.8f+strip*6)*smooth(-d.x*3.2f)+rim*3)
        + fill*(panel*1.6f*smooth(3*d.x-0.5f)+4*strip*smooth(d.x*8))
        + white*(top*0.38f+3*square(sat(1-std::abs(d.x+0.49f)*29))*panel);
}

Vec trace(Vec p, Vec d, int depth, bool inside=false) {
    if (depth > 7) return lights(d)*0.16f;
    float distance = 14;
    Vec normal{};
    const Vec local = p-Vec{0,tip,0};
    const Vec center = local-Vec{0,0.8f,0};
    if (sphere) {
        const float b = center.dot(d);
        const float discriminant = b*b - center.dot(center) + 0.64f;
        if (discriminant>0) {
            float hit = -b + (inside ? 1 : -1)*std::sqrt(discriminant);
            if (hit>0.0001f) {
                distance=hit;
                normal=(center+d*hit).unit()*(inside ? -1 : 1);
            }
        }
    } else if (sides >= 3 && center.dot(center)-square(center.dot(d)) < 1.6f) {
        float near = 0, far = 20;
        Vec entering{}, exiting{};
        for (auto f : facets) {
            const float denom = f.normal.dot(d);
            const float gap = f.offset-f.normal.dot(local);
            if (std::abs(denom)<1e-7f) {
                if (gap<0) { far=-1; break; }
                continue;
            }
            float hit = gap/denom;
            if (denom<0 && hit>near) { near=hit; entering=f.normal; }
            if (denom>0 && hit<far) { far=hit; exiting=f.normal*(-1); }
            if (near>far) break;
        }
        if (near<far && (inside || near>0.0001f)) {
            distance=inside ? far : near;
            normal=inside ? exiting : entering;
        }
    }
    if (!inside && depth<=2 && (d.y<0 || p.y<1.55f)) {
        float s = d.y < -0.001f ? std::max(0.004f,(1.55f-p.y)/d.y) : 0.004f;
        float prev = s;
        while (s < distance) {
            Vec q = p+d*s;
            if (q.y>1.55f && d.y>=0) break;
            if (std::abs(q.x)>4.96f || std::abs(q.z)>4.96f) break;
            float gap = q.y - sample(q.x,q.z);
            if (gap<=0) {
                for (int i=0;i<6;i++) {
                    float m=(s+prev)*0.5f;
                    Vec b=p+d*m;
                    if (b.y<sample(b.x,b.z)) s=m; else prev=m;
                }
                q=p+d*s;
                constexpr float h = pitch*0.72f;
                Vec n = Vec{sample(q.x-h,q.z)-sample(q.x+h,q.z),2*h,
                    sample(q.x,q.z-h)-sample(q.x,q.z+h)}.unit();
                Vec reflection = trace(q+n*0.007f,d-n*(2*n.dot(d)),depth+1);
                float occlusion = sat(0.41f+q.y*0.9f)*(depth == 1 ? 0.21f : 1.f);
                float edge = smooth((4.9f-std::max(std::abs(q.x),std::abs(q.z)))*0.58f);
                return reflection*(occlusion*edge)+ambient*0.034f+fill*(0.028f*sat(q.y));
            }
            prev=s;
            s += std::max(0.013f,gap*0.22f);
        }
    }
    if (distance >= 14) return lights(d)*(depth==0 ? 0.065f : 1.0f);
    Vec hit=p+d*distance;
    const float cosI = -d.dot(normal);
    const float eta = inside ? 1.62f : 1/1.62f;
    const float cos2 = 1-eta*eta*(1-cosI*cosI);
    Vec reflect=d+normal*(2*cosI);
    if (cos2<0) return trace(hit+reflect*0.0003f,reflect,depth+1,true)*0.94f;
    Vec refract = d*eta+normal*(eta*cosI-std::sqrt(cos2));
    const float fresnel = 0.06f+0.94f*std::pow(1-cosI,5.f);
    Vec reflected = inside ? lights(reflect)*0.1f : trace(hit+reflect*0.0003f,reflect,depth+1);
    Vec transmitted = trace(hit+refract*0.0003f,refract,depth+1,!inside);
    return reflected*fresnel + transmitted*Vec{0.94f,0.97f,1}*(1-fresnel);
}

int main() {
    int width, heightPx;
    Vec origin, forward, right, up;
    if (!(std::cin >> width >> heightPx >> origin >> forward >> right >> up
        >> key >> fill >> ambient >> clockTime >> tip >> spin >> strength
        >> freq >> sides >> impact >> releaseTime)) return 1;
    sphere = sides == 2;
    if (sides >= 3) crystal();
    std::vector<std::thread> workers;
    const int threads=std::clamp(int(std::thread::hardware_concurrency()),1,12);
    for (int id=0;id<threads;id++) workers.emplace_back([=]() {
        for (int y=id;y<grid;y+=threads) for (int x=0;x<grid;x++)
            height[y][x]=surface((x-grid/2)*pitch,(y-grid/2)*pitch);
    });
    for (auto& thread: workers) thread.join();
    return renderFrame(width,heightPx,origin,forward,right,up,
        [](Vec p, Vec d) { return trace(p,d,0); });
}
